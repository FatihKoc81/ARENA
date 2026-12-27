/* Sudoku Pro 9×9 — sahibin ekran kaydındaki (2026-11-26) görünüm ve oyun mantığı.
   Motor (SudokuMotor) saf fonksiyonlardır, node testleri tests/sudoku-pro.test.js içinde.
   Arayüz (ArenaSudoku.ac) mini-oyunlar.js'nin #arenaMiniGames katmanına çizilir. */
(function (global) {
  "use strict";

  /* ───────────── MOTOR ───────────── */
  var ZORLUK = { Kolay: 38, Orta: 46, Zor: 52, Uzman: 56 };
  var ZORLUKLAR = ["Kolay", "Orta", "Zor", "Uzman"];
  var HATA_SINIRI = 3;
  var RAKAM_BONUSU = 150;

  function karistir(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function satir(i) { return Math.floor(i / 9); }
  function sutun(i) { return i % 9; }
  function kutu(i) { return Math.floor(satir(i) / 3) * 3 + Math.floor(sutun(i) / 3); }
  function komsuMu(a, b) { return a !== b && (satir(a) === satir(b) || sutun(a) === sutun(b) || kutu(a) === kutu(b)); }

  function cozumSay(tahta, sinir) {
    var b = tahta.slice(), R = Array(9).fill(0), C = Array(9).fill(0), K = Array(9).fill(0);
    for (var i = 0; i < 81; i++) { var v = b[i]; if (!v) continue; var bit = 1 << (v - 1); if ((R[satir(i)] | C[sutun(i)] | K[kutu(i)]) & bit) return 0; R[satir(i)] |= bit; C[sutun(i)] |= bit; K[kutu(i)] |= bit; }
    function coz() {
      var en = -1, maske = 0, az = 10;
      for (var j = 0; j < 81; j++) { if (b[j]) continue; var o = 511 & ~(R[satir(j)] | C[sutun(j)] | K[kutu(j)]), n = 0; for (var z = o; z; z &= z - 1) n++; if (n < az) { az = n; en = j; maske = o; if (n <= 1) break; } }
      if (en < 0) return 1; if (az === 0) return 0;
      var r = satir(en), c = sutun(en), k = kutu(en), top = 0;
      while (maske) { var bt = maske & -maske; maske -= bt; b[en] = Math.log2(bt) + 1; R[r] |= bt; C[c] |= bt; K[k] |= bt; top += coz(); R[r] ^= bt; C[c] ^= bt; K[k] ^= bt; b[en] = 0; if (top >= sinir) return top; }
      return top;
    }
    return coz();
  }

  function uret(zorluk, rnd) {
    rnd = rnd || Math.random;
    var rakam = karistir([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd), sat = [], sut = [];
    karistir([0, 1, 2], rnd).forEach(function (b) { karistir([0, 1, 2], rnd).forEach(function (r) { sat.push(b * 3 + r); }); });
    karistir([0, 1, 2], rnd).forEach(function (b) { karistir([0, 1, 2], rnd).forEach(function (c) { sut.push(b * 3 + c); }); });
    var cozum = [];
    for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) cozum.push(rakam[(sat[r] * 3 + Math.floor(sat[r] / 3) + sut[c]) % 9]);
    var hedef = ZORLUK[zorluk] || ZORLUK.Kolay, tahta = cozum.slice(), bos = 0, sira = karistir(Array.from({ length: 81 }, function (_, i) { return i; }), rnd);
    for (var x = 0; x < 81 && bos < hedef; x++) { var ix = sira[x]; tahta[ix] = 0; if (cozumSay(tahta, 2) === 1) bos++; else tahta[ix] = cozum[ix]; }
    return { cozum: cozum, bulmaca: tahta };
  }

  function adaylar(tahta, i) {
    if (tahta[i]) return [];
    var var_ = {};
    for (var j = 0; j < 81; j++) if (tahta[j] && komsuMu(i, j)) var_[tahta[j]] = 1;
    var s = []; for (var v = 1; v <= 9; v++) if (!var_[v]) s.push(v); return s;
  }

  /* Only the final nine visible, logically forced cells can be auto-completed.
     A contradiction, nonunique puzzle, or a step requiring guessing cancels the whole plan. */
  var OTO_SINIR=9;
  function otoPlan(tahta) {
    if(!Array.isArray(tahta)||tahta.length!==81||tahta.some(function(x){return !Number.isInteger(x)||x<0||x>9;}))return null;
    var bos=tahta.filter(function(x){return !x;}).length;
    if(!bos||bos>OTO_SINIR||cozumSay(tahta,2)!==1)return null;
    var b=tahta.slice(),plan=[],units=[];
    for(var n=0;n<9;n++){
      var row=[],col=[],box=[];
      for(var j=0;j<9;j++){row.push(n*9+j);col.push(j*9+n);box.push((Math.floor(n/3)*3+Math.floor(j/3))*9+(n%3)*3+j%3);}
      units.push(row,col,box);
    }
    while(plan.length<bos){
      var a=Array.from({length:81},function(_,i){return adaylar(b,i);}),hit=null;
      for(var i=0;i<81;i++)if(!b[i]&&a[i].length===1){hit={i:i,v:a[i][0]};break;}
      if(!hit) for(var u=0;u<units.length&&!hit;u++)for(var v=1;v<=9&&!hit;v++){
        var cells=units[u];if(cells.some(function(i){return b[i]===v;}))continue;
        var opts=cells.filter(function(i){return a[i].indexOf(v)>=0;});
        if(opts.length===1)hit={i:opts[0],v:v};
      }
      if(!hit)return null;
      b[hit.i]=hit.v;plan.push(hit);
    }
    return plan;
  }

  /* Doğru hücre puanı: 250'den başlar, oyunun 21. saniyesinden sonra her saniye 1 azalır (kayıtta 250 → 248 → 239 → 234), en az 50. */
  function hucrePuani(saniye) { return Math.max(50, 250 - Math.max(0, Math.floor(saniye) - 21)); }

  function yeniOyun(zorluk, rnd) {
    var u = uret(zorluk, rnd);
    return {
      zorluk: ZORLUKLAR.indexOf(zorluk) >= 0 ? zorluk : "Kolay",
      cozum: u.cozum, verilen: u.bulmaca.map(function (v) { return v > 0; }), tahta: u.bulmaca.slice(),
      notlar: Array(81).fill(0), hata: 0, puan: 0, gecmis: [], puanli: {}, otoNot: false, bitti: false, kaybetti: false
    };
  }

  function kalan(st, v) { var n = 0; for (var i = 0; i < 81; i++) if (st.tahta[i] === v) n++; return 9 - n; }
  function kaydet(st) { st.gecmis.push({ tahta: st.tahta.slice(), notlar: st.notlar.slice() }); if (st.gecmis.length > 200) st.gecmis.shift(); }

  /* Rakam yerleştir. Doğruysa kalır ve puan verir; yanlışsa hata sayılır ve hücre boş kalır (arayüz rakamı kırmızı gösterir; aynı hücreye tekrar dokununca siler). */
  function yerlestir(st, i, v, saniye) {
    var ol = [];
    if (st.bitti || st.verilen[i] || st.tahta[i] === st.cozum[i] || v < 1 || v > 9) return ol;
    if (v !== st.cozum[i]) {
      st.hata++; ol.push({ tur: "yanlis", i: i, v: v });
      if (st.hata >= HATA_SINIRI) { st.bitti = true; st.kaybetti = true; ol.push({ tur: "kaybetti" }); }
      return ol;
    }
    kaydet(st);
    st.tahta[i] = v; st.notlar[i] = 0;
    var bit = 1 << (v - 1);
    for (var j = 0; j < 81; j++) if (komsuMu(i, j)) st.notlar[j] &= ~bit;
    if (!st.puanli[i]) { st.puanli[i] = 1; var p = hucrePuani(saniye); st.puan += p; ol.push({ tur: "dogru", i: i, puan: p }); }
    else ol.push({ tur: "dogru", i: i, puan: 0 });
    if (kalan(st, v) === 0 && !st.puanli["r" + v]) { st.puanli["r" + v] = 1; st.puan += RAKAM_BONUSU; ol.push({ tur: "rakamBitti", v: v, puan: RAKAM_BONUSU }); }
    if (st.tahta.every(function (x, k) { return x === st.cozum[k]; })) { st.bitti = true; ol.push({ tur: "kazandi" }); }
    return ol;
  }

  function notDegistir(st, i, v) {
    if (st.bitti || st.tahta[i] || v < 1 || v > 9) return false;
    kaydet(st); st.notlar[i] ^= 1 << (v - 1); return true;
  }

  function sil(st, i) {
    if (st.bitti || i < 0 || st.tahta[i] || !st.notlar[i]) return false;
    kaydet(st); st.notlar[i] = 0; return true;
  }

  function geriAl(st) {
    if (st.bitti || !st.gecmis.length) return false;
    var g = st.gecmis.pop(); st.tahta = g.tahta; st.notlar = g.notlar; return true;
  }

  /* Hızlı Kalem: boş hücrelerin hepsine olası adayları yazar; tekrar basınca notları temizler. */
  function hizliKalem(st) {
    if (st.bitti) return false;
    kaydet(st);
    st.otoNot = !st.otoNot;
    for (var i = 0; i < 81; i++) {
      if (st.tahta[i]) { st.notlar[i] = 0; continue; }
      if (!st.otoNot) { st.notlar[i] = 0; continue; }
      st.notlar[i] = adaylar(st.tahta, i).reduce(function (m, v) { return m | (1 << (v - 1)); }, 0);
    }
    return true;
  }

  /* Akıllı İpucu: seçili boş hücreye, yoksa en az adaylı boş hücreye doğru rakamı yazar (puan vermez). */
  function ipucu(st, secili) {
    if (st.bitti) return null;
    var hedef = -1;
    if (secili >= 0 && !st.tahta[secili]) hedef = secili;
    else { var az = 10; for (var i = 0; i < 81; i++) { if (st.tahta[i]) continue; var n = adaylar(st.tahta, i).length; if (n < az) { az = n; hedef = i; } } }
    if (hedef < 0) return null;
    st.puanli[hedef] = 1;
    return { i: hedef, olaylar: yerlestir(st, hedef, st.cozum[hedef], 0) };
  }

  var Motor = { ZORLUKLAR: ZORLUKLAR, HATA_SINIRI: HATA_SINIRI, RAKAM_BONUSU: RAKAM_BONUSU, cozumSay: cozumSay, uret: uret, adaylar: adaylar, hucrePuani: hucrePuani, yeniOyun: yeniOyun, kalan: kalan, yerlestir: yerlestir, notDegistir: notDegistir, sil: sil, geriAl: geriAl, hizliKalem: hizliKalem, ipucu: ipucu, komsuMu: komsuMu, otoPlan:otoPlan, OTO_SINIR:OTO_SINIR };
  if (typeof module !== "undefined" && module.exports) module.exports = Motor;
  global.SudokuMotor = Motor;
  if (typeof document === "undefined") return;

  /* ───────────── ARAYÜZ ───────────── */
  var ICON = {
    geri: '<svg viewBox="0 0 24 24"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>',
    yildiz: '<svg viewBox="0 0 24 24"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/></svg>',
    paylas: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    palet: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.6-.8 1.3-1.7-.4-1.1.3-2.3 1.6-2.3H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7.3" r="1.2"/><circle cx="14.5" cy="7.3" r="1.2"/><path d="M15.5 15.5l2.2 5.5 2.2-5.5M16.3 19h2.8" stroke-width="1.5"/></svg>',
    ayar: '<svg viewBox="0 0 24 24"><path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/><circle cx="12" cy="12" r="3.2"/></svg>',
    duraklat: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M10 8.5v7M14 8.5v7"/></svg>',
    oynat: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M10 8.3l6 3.7-6 3.7z"/></svg>',
    geriAl: '<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 4.5V9H9"/></svg>',
    sil: '<svg viewBox="0 0 24 24"><path d="M13.5 4.5l6 6-8.5 8.5H6.5l-3-3a1.4 1.4 0 0 1 0-2zM8.5 9.5l6 6M11 19h9"/></svg>',
    hizli: '<svg viewBox="0 0 24 24"><path d="M16.5 3.5l4 4L9 19l-5 1 1-5zM14 6l4 4M11.5 9.5l-2 3h2.5l-2 3M13 20h7M15.5 17.5H20"/></svg>',
    kalem: '<svg viewBox="0 0 24 24"><path d="M16.5 3.5l4 4L9 19l-5 1 1-5zM14 6l4 4"/></svg>',
    ipucu: '<svg viewBox="0 0 24 24"><path d="M9 17.5h6M10 20.5h4M12 6a5.5 5.5 0 0 0-3.5 9.7V17.5h7v-1.8A5.5 5.5 0 0 0 12 6zM10 12.5l1 2 1-2 1 2 1-2"/><path d="M5 3.5l.6 1.6 1.6.6-1.6.6L5 7.9l-.6-1.6-1.6-.6 1.6-.6zM3 10l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z" stroke-width="1.2"/></svg>',
    simsek: '<svg viewBox="0 0 24 24"><path d="M13 3L6 13.5h5L10 21l7-10.5h-5z"/></svg>'
  };

  var CSS = '#arenaMiniGames:has(.sdp){padding:0!important;background:var(--sdp-bg)!important;align-items:stretch!important;justify-content:stretch!important}' +
    '.sdp{--sdp-bg:#16191c;--sdp-cell:#1c2024;--sdp-line:#3e464c;--sdp-thick:#7c868c;--sdp-peer:#262c31;--sdp-sel:#33404b;--sdp-hl:#2a6dcc;--sdp-given:#cfd5dc;--sdp-user:#4b9af2;--sdp-icon:#a6aeb7;--sdp-text:#9aa1aa;--sdp-key:#20252a;--sdp-keyon:#2c343b;--sdp-blue:#2f8bff;--sdp-note:#9aa3ad;--sdp-red:#ff4d5b;' +
    'position:relative;width:100%;height:100%;min-height:100dvh;box-sizing:border-box;display:flex;flex-direction:column;background:var(--sdp-bg);color:var(--sdp-given);font-family:Roboto,system-ui,sans-serif;padding:calc(env(safe-area-inset-top) + 6px) 9px calc(env(safe-area-inset-bottom) + 10px);overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '.sdp.acik{--sdp-bg:#f4f6f8;--sdp-cell:#fff;--sdp-line:#d3d9de;--sdp-thick:#7d8a94;--sdp-peer:#e8edf2;--sdp-sel:#cfdcea;--sdp-hl:#2a6dcc;--sdp-given:#29323a;--sdp-user:#2271d8;--sdp-icon:#58626c;--sdp-text:#5f6871;--sdp-key:#e6eaee;--sdp-keyon:#d3dae1;--sdp-note:#6b7680}' +
    ':where(.sdp button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer}' +
    '.sdp svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}' +
    '.sdp-top{display:flex;align-items:center;height:56px;margin-top:1.2vh;padding:0 6px;color:var(--sdp-icon);flex:none}.sdp-top button{width:46px;height:46px;padding:7px;position:relative}.sdp-top .sdp-bos{flex:1}.sdp-top button+button{margin-left:6px}' +
    '.sdp-top .on svg{fill:#f6c94f;stroke:#f6c94f}.sdp-nokta{position:absolute;top:6px;right:5px;width:9px;height:9px;border-radius:50%;background:#ff3b30}' +
    '.sdp-puan{text-align:center;color:var(--sdp-blue);font:800 clamp(20px,5.6vw,27px) Nunito,Quicksand,"Varela Round",system-ui,sans-serif;margin-top:clamp(10px,5.5vh,64px);flex:none;letter-spacing:.2px}' +
    '.sdp-meta{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;color:var(--sdp-text);font:600 clamp(12px,3.3vw,15px) Nunito,Quicksand,system-ui,sans-serif;margin:4px 0 4px;flex:none}.sdp-meta .k{color:var(--sdp-red)}.sdp-meta>span:last-child{justify-self:end;display:flex;align-items:center;gap:5px}.sdp-meta button{width:clamp(26px,7vw,34px);height:clamp(26px,7vw,34px);color:var(--sdp-text)}' +
    '.sdp-grid{position:relative;display:grid;grid-template-columns:repeat(9,1fr);width:100%;max-width:680px;margin:0 auto;aspect-ratio:1;border:2px solid var(--sdp-thick);background:var(--sdp-thick);box-sizing:border-box;flex:none}' +
    '.sdp-c{position:relative;background:var(--sdp-cell);border-right:1px solid var(--sdp-line);border-bottom:1px solid var(--sdp-line);display:grid;place-items:center;font-size:clamp(22px,8.6vw,54px);font-weight:400;color:var(--sdp-given);line-height:1;min-width:0;overflow:hidden;transition:background .12s}' +
    '.sdp-c:nth-child(9n){border-right:0}.sdp-c:nth-child(3n):not(:nth-child(9n)){border-right:2px solid var(--sdp-thick)}.sdp-c:nth-child(n+19):nth-child(-n+27),.sdp-c:nth-child(n+46):nth-child(-n+54){border-bottom:2px solid var(--sdp-thick)}.sdp-c:nth-child(n+73){border-bottom:0}' +
    '.sdp-c.u{color:var(--sdp-user)}.sdp-c.p{background:var(--sdp-peer)}.sdp-c.s{background:var(--sdp-sel)}.sdp-c.h{background:var(--sdp-hl);color:#fff}' +
    '.sdp-c.y{color:var(--sdp-red);animation:sdpSalla .32s}@keyframes sdpSalla{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}' +
    '.sdp-n{position:absolute;inset:6%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);font-size:clamp(8px,2.5vw,15px);color:var(--sdp-note);font-weight:500}.sdp-n b{display:grid;place-items:center;font-weight:inherit;border-radius:2px;margin:1px}.sdp-n b.h{background:var(--sdp-hl);color:#fff}' +
    '.sdp-ucan{position:absolute;z-index:3;pointer-events:none;color:var(--sdp-blue);font:800 clamp(12px,3.6vw,17px) Nunito,system-ui,sans-serif;transform:translate(-50%,-50%);animation:sdpUc 1s ease-out forwards;text-shadow:0 0 4px var(--sdp-bg)}@keyframes sdpUc{0%{opacity:0;margin-top:6px}15%{opacity:1}70%{opacity:1}100%{opacity:0;margin-top:-26px}}' +
    '.sdp-alt{display:flex;justify-content:flex-end;max-width:680px;width:100%;margin:8px auto 0;flex:none}.sdp-anahtar{width:48px;height:26px;border-radius:13px;background:#3a4147;position:relative;transition:background .15s}.sdp-anahtar i{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#1d2226;color:#8c959d;padding:3px;box-sizing:border-box;transition:left .15s}.sdp-anahtar.on{background:var(--sdp-blue)}.sdp-anahtar.on i{left:25px;background:#fff;color:var(--sdp-blue)}' +
    '.sdp-araclar{display:grid;grid-template-columns:repeat(5,1fr);max-width:680px;width:100%;margin:auto auto 0;padding-top:12px;flex:none}.sdp-araclar button{display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--sdp-icon)}.sdp-araclar .ik{position:relative;width:clamp(34px,9.5vw,52px);height:clamp(34px,9.5vw,52px)}.sdp-araclar small{font:700 clamp(10px,2.9vw,14px) Nunito,Quicksand,system-ui,sans-serif;color:var(--sdp-text)}' +
    '.sdp-araclar .on .ik,.sdp-araclar .on small{color:var(--sdp-blue)}.sdp-araclar .on .ik svg{fill:currentColor;fill-opacity:.25}' +
    '.sdp-rozet{position:absolute;top:-6px;right:-14px;min-width:24px;height:20px;padding:0 5px;border-radius:10px;box-sizing:border-box;font:800 11px/20px system-ui,sans-serif;text-align:center;color:#fff;background:var(--sdp-blue);border:2px solid var(--sdp-bg)}.sdp-rozet.k{background:#5a636b}.sdp-rozet.i{font-size:15px;line-height:16px}' +
    '.sdp-tus{display:grid;grid-template-columns:repeat(9,1fr);gap:clamp(4px,1.2vw,8px);max-width:680px;width:100%;margin:clamp(10px,3.2vh,40px) auto auto;flex:none}.sdp-tus button{position:relative;height:clamp(52px,8.6vh,96px);border-radius:clamp(10px,3vw,16px);background:var(--sdp-key);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:0}.sdp-tus b{color:var(--sdp-user);font-size:clamp(26px,7.6vw,44px);font-weight:400;line-height:1}.sdp-tus small{font-size:clamp(11px,2.8vw,14px);color:var(--sdp-text)}' +
    '.sdp-tus button.on{background:var(--sdp-keyon)}.sdp-tus button.on b{color:#5aa7ff;transform:scale(1.08)}.sdp-tus button.yok{visibility:hidden}.sdp-tus .sdp-ucan{top:-6px;left:50%}' +
    '.sdp-perde{position:absolute;inset:0;z-index:5;background:color-mix(in srgb,var(--sdp-bg) 92%,transparent);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px}.sdp-perde h2{margin:0;font:800 26px Nunito,system-ui,sans-serif;color:var(--sdp-given)}.sdp-perde p{margin:0;color:var(--sdp-text);font-size:15px;line-height:1.5}.sdp-perde .btn{min-width:210px;padding:14px 20px;border-radius:26px;background:var(--sdp-blue);color:#fff;font-weight:800;font-size:16px}.sdp-perde .btn.ikinci{background:var(--sdp-key);color:var(--sdp-given)}.sdp-perde .zr{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.sdp-perde .zr button{padding:9px 14px;border-radius:18px;background:var(--sdp-key);color:var(--sdp-given);font-weight:700}.sdp-perde .zr button.on{background:var(--sdp-blue);color:#fff}' +
    '.sdp:has(>.sdp-perde) .sdp-top{position:relative;z-index:6;pointer-events:none}.sdp:has(>.sdp-perde) .sdp-top [data-sd="geri"]{pointer-events:auto}' +
    '.sdp-grid .sdp-perde{background:var(--sdp-cell)}.sdp-grid .sdp-perde button{width:72px;height:72px;color:var(--sdp-blue)}' +
    '.sdp-auto{position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%);width:78%;display:flex;align-items:center;justify-content:center;gap:5px;flex-direction:column;border-radius:14px;background:#169c39;color:white;padding:12px 10px;text-align:center;font-weight:800;box-shadow:0 5px 18px #0005;pointer-events:none}.sdp-auto span{font-size:clamp(14px,4vw,20px)}.sdp-auto button{pointer-events:auto;font-size:12px;border:1px solid #ffffffa0;border-radius:12px;padding:4px 10px;color:white}.sdp-c.oto{animation:sdpOto .42s ease-out;background:var(--sdp-hl);color:white;z-index:1}@keyframes sdpOto{0%{transform:scale(.74);opacity:.5}100%{transform:scale(1);opacity:1}}.sdp-auto-parca{position:absolute;z-index:3;left:50%;top:50%;pointer-events:none;width:8px;height:11px;border-radius:2px;animation:sdpKonfeti .85s ease-out both;animation-delay:var(--d);background:var(--c)}@keyframes sdpKonfeti{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r))}}.sdp-check{position:absolute;left:50%;top:50%;z-index:4;transform:translate(-50%,-50%);width:60px;height:60px;border-radius:50%;background:#169c39;color:#fff;display:grid;place-items:center;font-size:36px;font-weight:900;box-shadow:0 2px 14px #0005}.sdp-auto-sec{display:flex;gap:10px;align-items:center;justify-content:center;color:var(--sdp-given);font-size:14px}.sdp-auto-sec input{accent-color:var(--sdp-blue);width:20px;height:20px}@media(prefers-reduced-motion:reduce){.sdp-c.oto,.sdp-auto-parca{animation:none!important}.sdp-auto-parca{display:none}.sdp-ucan{animation:none!important}}' +
    '@media(max-height:700px){.sdp-top{margin-top:0}.sdp-puan{margin-top:6px}.sdp-araclar{margin-top:10px}.sdp-tus{margin-top:10px}.sdp-tus button{height:54px}}';

  var LS = { zorluk: "arenaSudokuZorluk", tema: "arenaSudokuTema", fav: "arenaSudokuFavori", palet: "arenaSudokuPaletGoruldu", seviye: "arenaSudokuLevel", oto:"arenaSudokuOtoTamamla_v1" };
  function oku(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function yaz(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function bicim(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function sure(sn) { sn = Math.floor(sn); return String(Math.floor(sn / 60)).padStart(2, "0") + ":" + String(sn % 60).padStart(2, "0"); }
  function ses(tur) { try { if (global.Arena3D && global.Arena3D.sfx) global.Arena3D.sfx("miniSudoku", tur); } catch (e) {} }
  function titret(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  var kok, el, st, ui, zamanlayici, kapatFn, otoTimer, puanNesil=0;

  function stilEkle() { if (document.getElementById("sdpStil")) return; var s = document.createElement("style"); s.id = "sdpStil"; s.textContent = CSS; document.head.appendChild(s); }

  function gecen() { return ((ui.bitis || ui.duraklatildi || Date.now()) - ui.basla - ui.molaToplam) / 1000; }

  function baslat(zorluk) {
    clearTimeout(otoTimer);puanNesil++;
    st = Motor.yeniOyun(zorluk || oku(LS.zorluk, "Kolay"));
    ui = { secili: -1, secRakam: 0, rakamOnce: ui ? ui.rakamOnce : false, kalem: false, basla: Date.now(), molaToplam: 0, duraklatildi: 0, gosterilenPuan: 0, yanlis: null, ayarlar: false, oto:false, otoPlan:null, otoSon:-1, otoGoster:false, bitis:0, zaferIslendi:false };
    ciz();
  }

  function ac(root, kapat) {
    stilEkle(); kok = root; kapatFn = kapat;
    ui = null; baslat();
    clearInterval(zamanlayici);
    zamanlayici = setInterval(function () {
      if (!el || !document.body.contains(el)) { clearInterval(zamanlayici); el = null; return; }
      var t = el.querySelector(".sdp-sure"); if (t) t.textContent = sure(gecen());
    }, 500);
  }

  function rakamTamamMi(v) { return Motor.kalan(st, v) === 0; }
  function sonrakiRakam(v) { for (var k = 1; k <= 9; k++) { var n = ((v - 1 + k) % 9) + 1; if (!rakamTamamMi(n)) return n; } return 0; }

  function hucreHtml(i) {
    var v = st.tahta[i], yan = ui.yanlis && ui.yanlis.i === i, cls = "sdp-c";
    var vurgu = ui.rakamOnce ? ui.secRakam : (ui.secili >= 0 ? st.tahta[ui.secili] : 0);
    if (ui.secili >= 0 && Motor.komsuMu(i, ui.secili)) cls += " p";
    if (ui.secili === i) cls += " s";
    if (v && !st.verilen[i]) cls += " u";
    if (v && vurgu && v === vurgu) cls += " h";
    if (yan) cls += " y";
    if(ui.otoSon===i)cls+=" oto";
    var ic = yan ? ui.yanlis.v : (v || "");
    if (!v && !yan && st.notlar[i]) {
      ic = '<span class="sdp-n">';
      for (var n = 1; n <= 9; n++) ic += (st.notlar[i] & (1 << (n - 1))) ? '<b' + (vurgu === n ? ' class="h"' : '') + '>' + n + '</b>' : '<b></b>';
      ic += '</span>';
    }
    return '<button class="' + cls + '" data-sd="hucre" data-i="' + i + '" aria-label="Satır ' + (Math.floor(i / 9) + 1) + ' sütun ' + (i % 9 + 1) + '">' + ic + '</button>';
  }

  function ciz() {
    if (!kok) return;
    if (!el || !kok.contains(el)) { kok.innerHTML = ""; el = document.createElement("div"); kok.appendChild(el); }
    el.className = "sdp" + (oku(LS.tema, "koyu") === "acik" ? " acik" : "");
    var h = '<header class="sdp-top"><button data-sd="geri" aria-label="Geri">' + ICON.geri + '</button><span class="sdp-bos"></span>' +
      '<button data-sd="favori" class="' + (oku(LS.fav, "0") === "1" ? "on" : "") + '" aria-label="Favori">' + ICON.yildiz + '</button>' +
      '<button data-sd="paylas" aria-label="Paylaş">' + ICON.paylas + '</button>' +
      '<button data-sd="tema" aria-label="Tema">' + ICON.palet + (oku(LS.palet, "0") === "1" ? "" : '<span class="sdp-nokta"></span>') + '</button>' +
      '<button data-sd="ayarlar" aria-label="Ayarlar">' + ICON.ayar + '</button></header>';
    h += '<div class="sdp-puan">Puan: <span class="sdp-pd">' + bicim(ui.gosterilenPuan) + '</span></div>';
    h += '<div class="sdp-meta"><span>Hatalar: <span class="' + (st.hata ? "k" : "") + '">' + st.hata + '</span>/' + Motor.HATA_SINIRI + '</span><span>' + st.zorluk + '</span><span><span class="sdp-sure">' + sure(gecen()) + '</span><button data-sd="duraklat" aria-label="Duraklat">' + (ui.duraklatildi ? ICON.oynat : ICON.duraklat) + '</button></span></div>';
    h += '<div class="sdp-grid">';
    for (var i = 0; i < 81; i++) h += hucreHtml(i);
    if(ui.oto&&!ui.duraklatildi)h+='<div class="sdp-auto" role="status" aria-live="polite"><span>Otomatik tamamlanıyor…</span><button data-sd="otoIptal">Elle tamamla</button></div>';
    if(ui.otoGoster)h+='<div class="sdp-check" role="status" aria-label="Sudoku tamamlandı">✓</div>';
    if (ui.duraklatildi) h += '<div class="sdp-perde"><button data-sd="duraklat" aria-label="Devam">' + ICON.oynat + '</button><p>Oyun duraklatıldı</p></div>';
    h += '</div>';
    h += '<div class="sdp-alt"><button class="sdp-anahtar' + (ui.rakamOnce ? " on" : "") + '" data-sd="rakamOnce" aria-label="Önce rakam seç modu"><i>' + ICON.simsek + '</i></button></div>';
    var hizliKapali = ui.kalem;
    h += '<div class="sdp-araclar">' +
      '<button data-sd="geriAl"><span class="ik">' + ICON.geriAl + '</span><small>Geri Al</small></button>' +
      '<button data-sd="sil"><span class="ik">' + ICON.sil + '</span><small>Sil</small></button>' +
      '<button data-sd="hizli" class="' + (st.otoNot ? "on" : "") + '"><span class="ik">' + ICON.hizli + (hizliKapali ? '<span class="sdp-rozet k">OFF</span>' : '<span class="sdp-rozet i">∞</span>') + '</span><small>Hızlı Kalem</small></button>' +
      '<button data-sd="kalem" class="' + (ui.kalem ? "on" : "") + '"><span class="ik">' + ICON.kalem + '<span class="sdp-rozet' + (ui.kalem ? "" : " k") + '">' + (ui.kalem ? "ON" : "OFF") + '</span></span><small>Kalem</small></button>' +
      '<button data-sd="ipucu"><span class="ik">' + ICON.ipucu + '<span class="sdp-rozet i">∞</span></span><small>Akıllı İpucu</small></button></div>';
    h += '<div class="sdp-tus">';
    for (var n = 1; n <= 9; n++) { var k = Motor.kalan(st, n); h += '<button data-sd="rakam" data-n="' + n + '" class="' + (k === 0 ? "yok" : "") + (ui.rakamOnce && ui.secRakam === n ? " on" : "") + '"><b>' + n + '</b><small>' + k + '</small></button>'; }
    h += '</div>';
    if (st.bitti&&!ui.otoGoster) h += sonPerde();
    else if (ui.ayarlar) h += ayarPerde();
    el.innerHTML = h;
  }

  function sonPerde() {
    if (st.kaybetti) return '<div class="sdp-perde"><h2>Oyun bitti</h2><p>' + Motor.HATA_SINIRI + ' hata hakkın doldu.<br>Puan: ' + bicim(st.puan) + '</p><button class="btn" data-sd="yeni">Yeni Oyun</button><button class="btn ikinci" data-sd="tekrar">Aynı Zorlukta Tekrar</button><button class="btn ikinci" data-sd="geri">Çıkış</button></div>';
    return '<div class="sdp-perde"><h2>Tebrikler!</h2><p>' + st.zorluk + ' Sudoku tamamlandı.<br>Süre: ' + sure(gecen()) + ' · Hatalar: ' + st.hata + '/' + Motor.HATA_SINIRI + '<br><b style="color:var(--sdp-blue);font-size:22px">Puan: ' + bicim(st.puan) + '</b></p><button class="btn" data-sd="yeni">Yeni Oyun</button><button class="btn ikinci" data-sd="geri">Çıkış</button></div>';
  }

  function ayarPerde() {
    var z = Motor.ZORLUKLAR.map(function (x) { return '<button data-sd="zorluk" data-z="' + x + '" class="' + (x === oku(LS.zorluk, "Kolay") ? "on" : "") + '">' + x + '</button>'; }).join("");
    return '<div class="sdp-perde"><h2>Ayarlar</h2><p>Zorluk (yeni oyunda geçerli)</p><div class="zr">' + z + '</div><label class="sdp-auto-sec"><input type="checkbox" data-sd="otoAyar" '+(oku(LS.oto,"1")==="1"?"checked":"")+'>Son 9 kesin hücreyi otomatik tamamla</label><button class="btn" data-sd="yeni">Yeni Oyun Başlat</button><button class="btn ikinci" data-sd="ayarlar">Kapat</button></div>';
  }

  function ucanYazi(hedef, metin) {
    if (!hedef) return;
    var u = document.createElement("span"); u.className = "sdp-ucan"; u.textContent = metin;
    if (hedef.classList.contains("sdp-c")) {
      var g = el.querySelector(".sdp-grid"), r = hedef.getBoundingClientRect(), gr = g.getBoundingClientRect();
      u.style.left = (r.left - gr.left + r.width / 2) + "px"; u.style.top = (r.top - gr.top + r.height * 0.18) + "px"; g.appendChild(u);
    } else hedef.appendChild(u);
    setTimeout(function () { if (u.parentNode) u.parentNode.removeChild(u); }, 1050);
  }

  /* Kazanınca genel ARENA puanı + günlük seri (zafer ekranı genel zafer algısının taradığı sınıflarda değil, bu yüzden doğrudan bildirilir). */
  function zaferPuani() {
    var kat = Math.max(1, Motor.ZORLUKLAR.indexOf(st.zorluk) + 1);
    try { if (global.Puan) global.Puan.ekle("miniSudoku", kat); } catch (e) {}
    try { if (global.ArenaSeri) global.ArenaSeri.kazandi("miniSudoku"); } catch (e) {}
  }
  function puanSay() {
    var hedef = st.puan, bas = ui.gosterilenPuan, t0 = performance.now(), gen=++puanNesil, oyun=st;
    if (hedef === bas) return;
    (function adim(t) {
      if(gen!==puanNesil||st!==oyun||!el||!document.body.contains(el))return;
      var o = Math.min(1, (t - t0) / 700); ui.gosterilenPuan = Math.round(bas + (hedef - bas) * (1 - Math.pow(1 - o, 3)));
      var p = el && el.querySelector(".sdp-pd"); if (p) p.textContent = bicim(ui.gosterilenPuan);
      if (o < 1 && st.puan === hedef) requestAnimationFrame(adim);
    })(t0);
  }

  function olaylariIsle(olaylar,auto) {
    var gec = [];
    olaylar.forEach(function (o) {
      if (o.tur === "yanlis") {
        // Sahip isteği 2026-12-18: yanlış rakam kırmızı kalır; aynı hücreye tekrar dokununca silinir (yeni hata sayılmaz).
        ui.yanlis = { i: o.i, v: o.v }; ses("wrong"); titret(60);
      } else if (o.tur === "dogru") { if (o.puan) gec.push(function () { ucanYazi(el.querySelector('[data-sd=hucre][data-i="' + o.i + '"]'), "+" + o.puan); }); ses("correct"); }
      else if (o.tur === "rakamBitti") {
        var v = o.v; gec.push(function () { var t = el.querySelector('[data-sd=rakam][data-n="' + v + '"]'); if (t) { t.classList.remove("yok"); t.style.visibility = "visible"; t.innerHTML = ""; t.style.background = "transparent"; ucanYazi(t, "+" + o.puan); setTimeout(function () { t.style.visibility = ""; }, 1050); } });
        if (ui.rakamOnce && ui.secRakam === v) ui.secRakam = sonrakiRakam(v);
      } else if (o.tur === "kazandi"&&!ui.zaferIslendi) { ui.zaferIslendi=true;ui.bitis=Date.now();ses("win"); yaz(LS.seviye, Number(oku(LS.seviye, 1)) + 1); zaferPuani(); if(auto){ui.oto=false;ui.otoGoster=true;} }
      else if (o.tur === "kaybetti") ses("lose");
    });
    ciz(); gec.forEach(function (f) { f(); }); puanSay();
    if(auto&&ui.otoGoster){konfeti();var oyun=st, durum=ui;clearTimeout(otoTimer);otoTimer=setTimeout(function(){if(st===oyun&&ui===durum&&el&&document.body.contains(el)){ui.otoGoster=false;ui.otoSon=-1;ui.gosterilenPuan=st.puan;ciz();}},800);}

  }

  function konfeti(){
    if(!el||global.matchMedia&&global.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    var grid=el.querySelector(".sdp-grid");if(!grid)return;
    var colors=["#50c9f2","#ffd05b","#ff7169","#68d991","#ad9af4"];
    for(var i=0;i<22;i++){var c=document.createElement("i"),a=i*2.399963;
      c.className="sdp-auto-parca";c.setAttribute("aria-hidden","true");
      c.style.setProperty("--x",Math.round(Math.cos(a)*(70+(i%5)*22))+"px");
      c.style.setProperty("--y",Math.round(Math.sin(a)*(70+(i%5)*22))+"px");
      c.style.setProperty("--c",colors[i%colors.length]);c.style.setProperty("--d",(i%4)*.035+"s");c.style.setProperty("--r",(i*67)+"deg");grid.appendChild(c);
      setTimeout(function(n){if(n.parentNode)n.parentNode.removeChild(n);},1050,c);
    }
  }
  function otoIptal(){clearTimeout(otoTimer);ui.oto=false;ui.otoPlan=null;ui.otoSon=-1;ui.otoGoster=false;ciz();}
  function otoAdim(oyun,durum){
    if(st!==oyun||ui!==durum||!el||!document.body.contains(el)||!ui.oto)return;
    if(ui.duraklatildi)return;
    if(st.bitti||ui.yanlis||!ui.otoPlan||!ui.otoPlan.length){otoIptal();return;}
    var adim=ui.otoPlan.shift();
    // The planner uses only the visible grid. The engine additionally checks the number
    // matches the saved unique solution before scoring it. A mismatch never creates an error.
    if(st.tahta[adim.i]||st.verilen[adim.i]||st.cozum[adim.i]!==adim.v){otoIptal();return;}
    ui.otoSon=ui.secili=adim.i;if(ui.rakamOnce)ui.secRakam=adim.v;
    var olay=Motor.yerlestir(st,adim.i,adim.v,gecen());if(!olay.some(function(o){return o.tur==="dogru";})){otoIptal();return;}
    olaylariIsle(olay,true);
    if(!st.bitti)otoTimer=setTimeout(function(){otoAdim(oyun,durum);},180);
  }
  function otoBaslat(){
    if(oku(LS.oto,"1")!=="1"||ui.oto||ui.yanlis||ui.kalem||ui.duraklatildi||st.bitti)return;
    var plan=Motor.otoPlan(st.tahta);if(!plan||!plan.length||plan.some(function(a){return st.cozum[a.i]!==a.v||st.verilen[a.i];}))return;
    ui.oto=true;ui.otoPlan=plan;ui.otoSon=-1;ciz();konfeti();
    var oyun=st,durum=ui;otoTimer=setTimeout(function(){otoAdim(oyun,durum);},300);
  }

  function yanlisSil(i) { if (ui.yanlis && ui.yanlis.i === i) { ui.yanlis = null; ciz(); return true; } return false; }

  function rakamGir(i, v) {
    if (i < 0 || st.tahta[i] || st.bitti) return;
    if (ui.yanlis && ui.yanlis.i === i && ui.yanlis.v === v) { yanlisSil(i); return; }
    if (ui.yanlis && !ui.kalem) ui.yanlis = null;
    if (ui.kalem) { if (Motor.notDegistir(st, i, v)) ciz(); return; }
    var olay=Motor.yerlestir(st, i, v, gecen());olaylariIsle(olay);if(olay.some(function(o){return o.tur==="dogru";}))otoBaslat();
  }

  function tikla(e) {
    var b = e.target.closest("[data-sd]"); if (!b || !el || !el.contains(b)) return;
    e.preventDefault(); e.stopPropagation();
    var a = b.dataset.sd, i = Number(b.dataset.i), n = Number(b.dataset.n);
    if (a === "geri") { clearInterval(zamanlayici);clearTimeout(otoTimer);puanNesil++;el = null; if (kapatFn) kapatFn(); return; }
    if(a==="otoIptal"){otoIptal();return;}
    if (a === "duraklat") { if (st.bitti) return; if (ui.duraklatildi) { ui.molaToplam += Date.now() - ui.duraklatildi; ui.duraklatildi = 0; if(ui.oto){var oyun=st,durum=ui;clearTimeout(otoTimer);otoTimer=setTimeout(function(){otoAdim(oyun,durum);},180);} } else {ui.duraklatildi = Date.now();clearTimeout(otoTimer);} ciz(); return; }
    if(ui.oto||ui.otoGoster)return;
    if(a==="otoAyar"){yaz(LS.oto,oku(LS.oto,"1")==="1"?"0":"1");ciz();return;}
    if (a === "favori") { yaz(LS.fav, oku(LS.fav, "0") === "1" ? "0" : "1"); ciz(); return; }
    if (a === "tema") { yaz(LS.palet, "1"); yaz(LS.tema, oku(LS.tema, "koyu") === "acik" ? "koyu" : "acik"); ciz(); return; }
    if (a === "paylas") { var m = "ARENA Sudoku Pro — " + st.zorluk + " bulmacada puanım: " + bicim(st.puan); try { if (navigator.share) navigator.share({ title: "ARENA Sudoku", text: m }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(m); } catch (x) {} return; }
    if (a === "ayarlar") { ui.ayarlar = !ui.ayarlar; ciz(); return; }
    if (a === "zorluk") { yaz(LS.zorluk, b.dataset.z); ciz(); return; }
    if (a === "yeni") { baslat(oku(LS.zorluk, "Kolay")); return; }
    if (a === "tekrar") { baslat(st.zorluk); return; }
    if (ui.duraklatildi || st.bitti) return;
    if (a === "rakamOnce") { ui.rakamOnce = !ui.rakamOnce; ui.secRakam = ui.rakamOnce ? (ui.secili >= 0 && st.tahta[ui.secili]) || 0 : 0; ciz(); return; }
    if (a === "hucre") {
      if (ui.rakamOnce && yanlisSil(i)) { ui.secili = i; return; }
      ui.secili = i;
      if (ui.rakamOnce) { if (st.tahta[i]) ui.secRakam = st.tahta[i]; else if (ui.secRakam) { rakamGir(i, ui.secRakam); return; } }
      ciz(); return;
    }
    if (a === "rakam") {
      if (rakamTamamMi(n)) return;
      if (ui.rakamOnce) { ui.secRakam = n; ciz(); return; }
      rakamGir(ui.secili, n); return;
    }
    if (a === "geriAl") { if (Motor.geriAl(st)) ciz(); return; }
    if (a === "sil") { if (yanlisSil(ui.secili)) return; if (Motor.sil(st, ui.secili)) ciz(); return; }
    if (a === "kalem") { ui.kalem = !ui.kalem; ciz(); return; }
    if (a === "hizli") { ui.kalem = false; Motor.hizliKalem(st); ciz(); return; }
    if (a === "ipucu") { var r = Motor.ipucu(st, ui.secili); if (r) { ui.secili = r.i; if (ui.rakamOnce) ui.secRakam = st.tahta[r.i]; olaylariIsle(r.olaylar); } return; }
  }

  document.addEventListener("click", function (e) { if (el && el.contains(e.target)) tikla(e); }, true);
  document.addEventListener("keydown", function (e) {
    if (!el || !document.body.contains(el) || !st || st.bitti || ui.duraklatildi || ui.oto || ui.otoGoster) return;
    if (/^[1-9]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); rakamGir(ui.secili, Number(e.key)); }
    else if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); e.stopPropagation(); if (Motor.sil(st, ui.secili)) ciz(); }
  }, true);

  global.ArenaSudoku = { ac: ac, durum: function () { return st; } };
})(typeof window !== "undefined" ? window : globalThis);
