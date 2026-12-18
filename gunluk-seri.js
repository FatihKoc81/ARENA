// Günlük Seri (sahip 2026-12-15 resmi: taç + kanatlı altın rozet, "Günlük Seri", 7 günlük şerit, yeşil "Devam Et").
// Her oyunun kendi serisi var: o oyunu bugün ilk kez kazanınca seri +1 (dün de kazanıldıysa), aksi hâlde 1'den başlar.
// Kazanma; arena-fx zafer algısından ("arena:win"), oyunların zafer yazılarından ya da ArenaSeri.kazandi(id) çağrısından gelir.
(function (W) {
  "use strict";
  var GUN = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
  var ODUL = [10, 10, 30, 10, 30, 10, 100]; // 3. ve 5. gün mavi hediye, 7. gün büyük kırmızı hediye
  function tarih(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function gunEkle(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  // kayıt {son, n} → yeni kayıt (bugün zaten sayıldıysa null)
  function ilerle(k, bugun) {
    var b = tarih(bugun);
    if (k && k.son === b) return null;
    var n = k && k.son === tarih(gunEkle(bugun, -1)) ? (k.n || 0) + 1 : 1;
    return { son: b, n: n };
  }
  // 7 günlük şerit: serinin bu haftalık döngüsünün ilk gününden başlar
  function serit(n, bugun) {
    var idx = (n - 1) % 7, bas = gunEkle(bugun, -idx), out = [];
    for (var i = 0; i < 7; i++) out.push({ ad: GUN[gunEkle(bas, i).getDay()], tur: i === 6 ? "buyuk" : i === 2 || i === 4 ? "hediye" : "palamut", alindi: i <= idx, bugun: i === idx, odul: ODUL[i] });
    return out;
  }
  // Oyunların zafer yazıları (RED: rakibin zaferi / kayıp yazısı zafer sayılmaz)
  var ZAFER = /kazand[ıi]n(?! ?m[ıi])|tebrikler|tamamland[ıi]|tamamlad[ıi]n|seviye \d+ tamam|[çc][öo]z[üu]ld[üu]|[çc][öo]zd[üu]n|elini bitirdin|bravo/i;
  var RED = /bot .*kazand|rakip .*kazand|kazand[ıi](?![\wçğıöşü])|kaybett|yenildin|kazanmak i[çc]in|kazand[ıi]n[ıi]z mı/i;
  // Kaybedilen/biten oyun: oynanan el olarak puan (sahip 2026-12-18: puan her oyunda artsın)
  var KAYIP = /oyun bitti|kaybett|yenildin|s[üu]re doldu|hamle kalmad|berabere|game over|elendin|bot .*kazand|rakip .*kazand/i;
  var Kural = { ilerle: ilerle, serit: serit, ODUL: ODUL, ZAFER: ZAFER, RED: RED, KAYIP: KAYIP };
  if (typeof module !== "undefined" && module.exports) { module.exports = Kural; return; }
  if (!W.document) return;

  function oku(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var css = [
    "#gseri{position:fixed;inset:0;z-index:2147483100;display:flex;flex-direction:column;align-items:center;overflow:hidden;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:linear-gradient(180deg,#eeac68 0%,#f3c288 40%,#fbe3bd 70%,#fdf0d8 100%);padding:calc(env(safe-area-inset-top) + 6vh) 18px calc(env(safe-area-inset-bottom) + 6vh);animation:gsGir .35s ease-out}",
    "#gseri::before{content:'';position:absolute;left:50%;top:27%;width:170vmax;height:170vmax;transform:translate(-50%,-50%);background:repeating-conic-gradient(from 0deg,#fff3 0 6deg,transparent 6deg 18deg);-webkit-mask:radial-gradient(circle,#000 0,transparent 32%);mask:radial-gradient(circle,#000 0,transparent 32%);animation:gsDon 30s linear infinite;pointer-events:none}",
    "#gseri>*{position:relative}",
    "#gseri .gs-rozet{position:relative;width:min(84vw,380px);aspect-ratio:1.18;flex:none;animation:gsZip .7s cubic-bezier(.2,1.6,.4,1) .1s both}",
    "#gseri .gs-rozet svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}",
    "#gseri .gs-sayi{position:absolute;left:50%;top:59%;transform:translate(-50%,-50%);font-size:min(30vw,138px);font-weight:1000;line-height:1;color:#fff4d6;-webkit-text-stroke:min(1.4vw,6px) #c25a0c;paint-order:stroke fill;text-shadow:0 5px 0 #b8540c,0 8px 14px #8a3a0466}",
    "#gseri h2{margin:2vh 0 0;font-size:min(13vw,60px);font-weight:1000;color:#b34e10;-webkit-text-stroke:min(1.6vw,7px) #fff6e4;paint-order:stroke fill;text-shadow:0 4px 8px #c0601a55;letter-spacing:.5px;animation:gsYuk .5s ease-out .35s both}",
    "#gseri p{margin:1.2vh 0 0;font-size:min(5.2vw,25px);font-weight:900;color:#a64413;text-align:center;white-space:nowrap;animation:gsYuk .5s ease-out .45s both}",
    "#gseri .gs-hafta{margin-top:auto;width:min(100%,520px);display:grid;grid-template-columns:repeat(7,1fr);gap:2px;padding:12px 6px 14px;border-radius:26px;background:#e7b58155;animation:gsYuk .5s ease-out .55s both}",
    "#gseri .gs-g{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}",
    "#gseri .gs-g b{font-size:min(4.4vw,19px);font-weight:900;color:#d7955c}#gseri .gs-g.bu b{color:#a3420e}",
    "#gseri .gs-g i{width:min(11vw,52px);height:min(11vw,52px);display:grid;place-items:center;font-style:normal;border-radius:50%}",
    "#gseri .gs-g i svg{width:58%;height:58%}",
    "#gseri .gs-g.palamut i{background:#e8b483;box-shadow:inset 0 0 0 2px #edc095}",
    "#gseri .gs-g.palamut.al i{background:radial-gradient(circle at 50% 40%,#ffe066,#f2b10f);box-shadow:inset 0 0 0 3px #d48a06,0 0 0 2px #fff6,0 3px 6px #b0600a66}",
    "#gseri .gs-g.bu i{animation:gsNab 1.2s ease-in-out infinite}",
    "#gseri .gs-g.hediye i,#gseri .gs-g.buyuk i{font-size:min(10vw,46px);border-radius:0;filter:drop-shadow(0 3px 3px #a0501a55)}",
    "#gseri .gs-g.hediye i{filter:hue-rotate(205deg) saturate(1.3) drop-shadow(0 3px 3px #a0501a55)}",
    "#gseri .gs-g.hediye.al i,#gseri .gs-g.buyuk.al i{animation:gsNab 1.2s ease-in-out infinite}",
    "#gseri .gs-odul{margin-top:1.6vh;min-height:1.4em;font-weight:900;font-size:min(4.6vw,20px);color:#8f3d0f;white-space:nowrap;animation:gsYuk .5s ease-out .65s both}",
    "#gseri .gs-devam{margin-top:3vh;width:min(68vw,330px);padding:min(4.4vw,20px) 0;border-radius:22px;border:3px solid #fff;background:linear-gradient(180deg,#5fd33a,#3cae1c);box-shadow:0 6px 0 #2a8a12,0 10px 18px #6a3a0a44,inset 0 3px 0 #fff5;color:#fff;font-size:min(8.6vw,40px);font-weight:1000;-webkit-text-stroke:min(.9vw,4px) #2c7a14;paint-order:stroke fill;cursor:pointer;animation:gsYuk .5s ease-out .75s both}",
    "#gseri .gs-devam:active{transform:translateY(4px);box-shadow:0 2px 0 #2a8a12}",
    "#gseri.cik{animation:gsCik .3s ease-in forwards}",
    "@keyframes gsGir{from{opacity:0}}@keyframes gsCik{to{opacity:0}}@keyframes gsDon{to{transform:translate(-50%,-50%) rotate(360deg)}}",
    "@keyframes gsZip{from{transform:scale(.3);opacity:0}}@keyframes gsYuk{from{transform:translateY(24px);opacity:0}}@keyframes gsNab{50%{transform:scale(1.1)}}"
  ].join("\n");

  var KANAT = '<g fill="#fff8f2" stroke="#f1d2c4" stroke-width="2">' +
    '<path d="M150 150 C110 120 60 112 30 126 C18 132 24 146 38 146 C62 148 100 150 150 166Z"/>' +
    '<path d="M150 168 C108 158 64 160 40 174 C28 182 36 196 50 194 C76 192 112 186 150 186Z"/>' +
    '<path d="M150 188 C114 186 80 192 60 206 C50 214 58 226 72 222 C96 216 124 208 152 204Z"/>' +
    '<path d="M152 206 C124 210 100 220 88 232 C80 242 92 250 104 244 C122 236 140 226 156 220Z"/></g>';
  var ROZET = '<svg viewBox="0 0 472 400">' +
    '<defs><radialGradient id="gsA" cx="50%" cy="38%" r="60%"><stop offset="0" stop-color="#fff27a"/><stop offset=".6" stop-color="#ffd21a"/><stop offset="1" stop-color="#f0a800"/></radialGradient>' +
    '<radialGradient id="gsT" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="#ffa53a"/><stop offset="1" stop-color="#f06a0a"/></radialGradient>' +
    '<linearGradient id="gsK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff06a"/><stop offset="1" stop-color="#f4b400"/></linearGradient></defs>' +
    KANAT + '<g transform="translate(472 0) scale(-1 1)">' + KANAT + '</g>' +
    '<circle cx="236" cy="236" r="122" fill="#e89a00"/><circle cx="236" cy="230" r="120" fill="url(#gsA)"/>' +
    '<circle cx="236" cy="232" r="88" fill="#d65a06"/><circle cx="236" cy="236" r="84" fill="url(#gsT)"/>' +
    '<g><path d="M150 92 L168 30 L204 66 L236 16 L268 66 L304 30 L322 92Z" fill="url(#gsK)" stroke="#e8a200" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="146" y="88" width="180" height="26" rx="12" fill="url(#gsK)" stroke="#e8a200" stroke-width="4"/>' +
    '<circle cx="168" cy="30" r="11" fill="#ffe14a" stroke="#e8a200" stroke-width="3"/><circle cx="236" cy="14" r="12" fill="#ffe14a" stroke="#e8a200" stroke-width="3"/><circle cx="304" cy="30" r="11" fill="#ffe14a" stroke="#e8a200" stroke-width="3"/></g></svg>';
  var PALAMUT = '<svg viewBox="0 0 24 24"><path d="M5 10c0-3 3-5 7-5s7 2 7 5z" fill="#9a4a10"/><path d="M6 10h12c0 5-3 9-6 10-3-1-6-5-6-10z" fill="#c4661a"/><path d="M12 5V2.5" stroke="#9a4a10" stroke-width="2" stroke-linecap="round"/></svg>';
  var PALAMUT_SOLUK = PALAMUT.replace(/#9a4a10/g, "#f3cba6").replace("#c4661a", "#f3cba6");

  function goster(n, odul) {
    if (document.getElementById("gseri")) return;
    if (!document.getElementById("gseriCss")) { var st = document.createElement("style"); st.id = "gseriCss"; st.textContent = css; document.head.appendChild(st); }
    var gunler = serit(n, new Date());
    var el = document.createElement("div"); el.id = "gseri"; el.setAttribute("role", "dialog");
    el.innerHTML = '<div class="gs-rozet">' + ROZET + '<span class="gs-sayi">' + n + '</span></div><h2>Günlük Seri</h2><p>Kazanma Serisi +1, devam et!</p>' +
      '<div class="gs-hafta">' + gunler.map(function (g) {
        var ic = g.tur === "palamut" ? (g.alindi ? PALAMUT : PALAMUT_SOLUK) : "🎁";
        return '<div class="gs-g ' + g.tur + (g.alindi ? " al" : "") + (g.bugun ? " bu" : "") + '"><b>' + g.ad + "</b><i>" + ic + "</i></div>";
      }).join("") + '</div><div class="gs-odul">' + (odul ? "+" + odul + " altın kazandın" : "") + '</div><button class="gs-devam" type="button">Devam Et</button>';
    document.body.appendChild(el);
    try { if (W.ArenaFX && W.ArenaFX.play) W.ArenaFX.play("win"); } catch (e) {}
    el.querySelector(".gs-devam").onclick = function () { el.classList.add("cik"); setTimeout(function () { el.remove(); }, 300); };
  }

  var oyun = "", acikT = 0, bekle = 0;
  function kazandi(id) {
    id = id || oyun || "genel";
    try { if (W.Puan && W.Puan.zafer && id !== "genel") W.Puan.zafer(id); } catch (e) {} // her zafer lig puanına yazılır

    var anahtar = "arenaSeri_" + id, yeni = ilerle(oku(anahtar), new Date());
    if (!yeni) return false;
    yaz(anahtar, yeni);
    var odul = ODUL[(yeni.n - 1) % 7];
    try { if (W.Ekonomi && W.Ekonomi.ekle) W.Ekonomi.ekle(odul); } catch (e) {}
    clearTimeout(bekle); bekle = setTimeout(function () { goster(yeni.n, odul); }, 1700); // önce oyunun kendi zafer ekranı görünsün
    return true;
  }
  W.addEventListener("arena:game-start", function (e) { oyun = (e.detail && e.detail.id) || oyun; acikT = Date.now(); });
  W.addEventListener("arena:game-close", function () { oyun = ""; });
  W.addEventListener("arena:home", function () { oyun = ""; });
  W.addEventListener("arena:win", function () { if (oyun && Date.now() - acikT > 3000) kazandi(oyun); });

  // Ek zafer algısı: oyunların sonuç / mesaj alanlarındaki kazanma yazıları
  var SEC = '[class*="son"],[class*="sonuc"],[class*="msg"],[class*="result"],[class*="status"],[class*="durum"],[class*="big"],[class*="bitti"],[id*="result"],[id*="status"]';
  var sonMetin = "";
  function tara() {
    if (!oyun || Date.now() - acikT < 3000 || document.getElementById("gseri")) return;
    var els = document.querySelectorAll(SEC);
    for (var i = 0; i < els.length; i++) {
      var e = els[i]; if (!e.offsetParent && getComputedStyle(e).position !== "fixed") continue;
      var t = (e.textContent || "").trim(); if (!t || t.length > 140) continue;
      if (ZAFER.test(t) && !RED.test(t)) { if (t === sonMetin) return; sonMetin = t; kazandi(oyun); return; }
      if (KAYIP.test(t)) { if (t === sonMetin) return; sonMetin = t; try { if (W.Puan && W.Puan.oyunSonu) W.Puan.oyunSonu(oyun, "bitti"); } catch (e) {} return; }
    }
    sonMetin = ""; // zafer yazısı kalktı: aynı yazı bir sonraki zaferde yine sayılsın
  }
  var zT = 0;
  function izle() { new MutationObserver(function () { clearTimeout(zT); zT = setTimeout(tara, 250); }).observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.body) izle(); else document.addEventListener("DOMContentLoaded", izle);

  W.ArenaSeri = { kazandi: kazandi, goster: goster, durum: function (id) { return oku("arenaSeri_" + id); } };
})(typeof window !== "undefined" ? window : globalThis);
