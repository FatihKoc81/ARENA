/* masa-gercek.js — ARENA'nın gerçek masaları: Okey, 101, Batak ve Poker (botlara karşı, çevrimdışı).
   Görünüm: sahibinin onayladığı masa görselleri (assets/masa-gercek/*.webp, 1870×841) birebir arka plan olarak
   kullanılır; taşlar, kartlar, isimler, sayılar ve düğmeler görseldeki yerlerine (görsel pikseli) yerleştirilir.
   - Okey: gösterge/okey/sahte okey, her oyuncunun kendi atılan yığını, soldakinin taşını alma, ortaya atarak bitirme
     (seri/grup ya da 7 çift), 2×13 ıstaka, sürükle-bırak, seri/çift diz.
   - 101: 2×16 ıstaka, dizilen perlerle 101+ ya da 5 çiftle açma, işleme, yerden alınan taşı kullanma zorunluluğu,
     el sonu cezaları ve puan tablosu.
   - Batak: sırayla artırılan ihale, koz, renge uyma / yükseltme / koz çakma zorunluluğu, koz kırılmadan kozla başlanmaz.
   - Poker: 5 kişilik Texas Hold'em; kör bahisler, 4 bahis turu, çekil/kontrol/gör/artır, all-in ve yan potlar.
   Sıra saat yönünün tersine: Sen (alt) → sağ → üst → sol. Lobi masa.js'de kalır. */
(function () {
  "use strict";
  if (window.ArenaGercekMasa) return;
  var ESKI = window.ArenaMasaOyunlari, C = window.ArenaTasCozucu;
  if (!ESKI || !C) { console.warn("ARENA gerçek masa: masa.js veya çözücü yok"); return; }
  var OYUNLAR = ["okey", "yuzbir", "batak"]; // poker kaldırıldı (sahip 2026-12-17: yaş sınırı yükselmesin)
  var RENK = C.RENK, RENK_AD = { red: "Kırmızı", blue: "Mavi", black: "Siyah", yellow: "Sarı", joker: "Sahte okey" };
  var AW = 1870, AH = 841, SURE = 30;
  var IS = { okey: ["Sen", "Deniz06", "Kadir61", "Beltre61"], yuzbir: ["Sen", "M55487304", "Osman N. E.", "M63149940"], batak: ["Sen", "Zeynep", "Kemal", "Mert"], poker: ["Sen", "Zorg", "Gölge", "Kerem", "Elif"] };
  function ISIM(p) { if (g && g.online) return g.adL[p]; return (IS[g && g.tur] || IS.okey)[p]; }

  function karistir(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function bekle(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bx(r, ek) { return 'style="left:' + r[0] + "px;top:" + r[1] + "px;width:" + r[2] + "px;height:" + r[3] + "px;" + (ek || "") + '"'; }
  function sayiYaz(n) { return Number(n || 0).toLocaleString("tr-TR"); }
  function altin() { try { return window.Ekonomi && window.Ekonomi.altin ? Number(window.Ekonomi.altin()) : 0; } catch (_) { return 0; } }
  function puanim() { try { return window.Puan && window.Puan.toplam ? Number(window.Puan.toplam()) : 0; } catch (_) { return 0; } }
  function seviye() { try { return Math.max(1, Number(JSON.parse(localStorage.getItem("arenaMobileProgress") || "{}").seviye) || 1); } catch (_) { return 1; } }
  function benimAdim() { try { var el = document.getElementById("arPlayerName"), t = el && el.textContent.trim(); return t && t !== "Misafir" ? t : "Sen"; } catch (_) { return "Sen"; } }

  /* ---------- ses ---------- */
  var ac = null;
  function sesAcik() { try { return !(window.Arena3D && window.Arena3D.settings && window.Arena3D.settings().sfxOn === false); } catch (_) { return true; } }
  function ses(tur) {
    try {
      if (!sesAcik()) return;
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      var t = ac.currentTime, uz = tur === "kart" ? 0.07 : tur === "fis" ? 0.09 : 0.045;
      var buf = ac.createBuffer(1, Math.floor(ac.sampleRate * uz), ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, tur === "kart" ? 2 : 4);
      var src = ac.createBufferSource(); src.buffer = buf;
      var f = ac.createBiquadFilter(); f.type = tur === "kart" ? "highpass" : "bandpass"; f.frequency.value = tur === "kart" ? 2500 : tur === "fis" ? 3200 : 1700; f.Q.value = 1.2;
      var gn = ac.createGain(); gn.gain.value = tur === "kart" ? 0.25 : 0.5;
      src.connect(f); f.connect(gn); gn.connect(ac.destination); src.start(t);
      if (tur === "kazan") {
        [523, 659, 784, 1047].forEach(function (hz, k) {
          var o = ac.createOscillator(), g2 = ac.createGain(); o.type = "triangle"; o.frequency.value = hz;
          g2.gain.setValueAtTime(0.0001, t + k * 0.12); g2.gain.exponentialRampToValueAtTime(0.18, t + k * 0.12 + 0.02); g2.gain.exponentialRampToValueAtTime(0.0001, t + k * 0.12 + 0.35);
          o.connect(g2); g2.connect(ac.destination); o.start(t + k * 0.12); o.stop(t + k * 0.12 + 0.4);
        });
      }
    } catch (_) {}
  }

  /* ---------- yön kilidi ---------- */
  function yonEklenti() { try { var Cp = window.Capacitor; if (!Cp) return null; var p = Cp.Plugins && Cp.Plugins.ScreenOrientation; if (!p && typeof Cp.registerPlugin === "function") p = Cp.registerPlugin("ScreenOrientation"); return p || null; } catch (_) { return null; } }
  function yatayKilitle() { var p = yonEklenti(); try { if (p && p.lock) { p.lock({ orientation: "landscape" }).catch(function () {}); return; } } catch (_) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {}); } catch (_) {} }
  function kilidiAc() { /* ana sayfa dikey sabit */ var p = yonEklenti(); try { if (p && p.lock) { p.lock({ orientation: "portrait" }).catch(function () {}); return; } } catch (_) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("portrait").catch(function () {}); } catch (_) {} }

  /* ---------- sahne: görsel 1870×841 koordinatında ---------- */
  var kok = null, sahne = null, art = null, masaEl = null, ucus = null, g = null, nesil = 0, cevir = false, W = 0, H = 0, olc = 1, olcY = 1, ox = 0, oy = 0;
  function kur() {
    if (kok) return;
    stil();
    kok = document.createElement("section"); kok.id = "agm"; kok.hidden = true;
    kok.innerHTML = '<div class="agm-sahne"><div class="agm-bulanik"></div><div class="agm-art"><img class="agm-bg" alt="" decoding="async"><div class="agm-masa" id="agmMasa"></div><div class="agm-durum" id="agmDurum" role="status"></div><div class="agm-ucus" aria-hidden="true"></div></div><div class="agm-pencere" id="agmPencere" hidden></div></div>';
    document.body.appendChild(kok);
    sahne = kok.querySelector(".agm-sahne"); art = kok.querySelector(".agm-art"); masaEl = kok.querySelector("#agmMasa"); ucus = kok.querySelector(".agm-ucus");
    kok.addEventListener("click", tikla);
    kok.addEventListener("pointerdown", basla, { passive: false }); kok.addEventListener("pointerdown", bkBasla, { passive: false });
    window.addEventListener("resize", olcu);
    window.addEventListener("keydown", function (e) { if (e.key === "Escape" && acik()) { e.preventDefault(); lobiyeDon(); } }, true);
    window.addEventListener("popstate", function () { if (acik()) kapat(); });
    try { var Cp = window.Capacitor, A = Cp && Cp.Plugins && Cp.Plugins.App; if (!A && Cp && Cp.registerPlugin) A = Cp.registerPlugin("App"); if (A && A.addListener) A.addListener("backButton", function () { if (acik()) lobiyeDon(); }); } catch (_) {}
  }
  function acik() { return !!(kok && !kok.hidden); }
  function olcu() {
    if (!kok) return;
    var iw = window.innerWidth, ih = window.innerHeight;
    cevir = ih > iw * 1.05;
    W = cevir ? ih : iw; H = cevir ? iw : ih;
    sahne.style.width = W + "px"; sahne.style.height = H + "px";
    sahne.style.transform = cevir ? "rotate(90deg) translateY(-100%)" : "none";
    /* tam ekran: boşluk bırakmadan doldur (en çok %1 kırp, kalan farkı hafif esnet) */
    var sx = W / AW, sy = H / AH, u = Math.min(Math.max(sx, sy), Math.min(sx, sy) * 1.02);
    olc = Math.max(sx, u); olcY = Math.max(sy, u); ox = (W - AW * olc) / 2; oy = (H - AH * olcY) / 2;
    art.style.transform = "translate(" + ox + "px," + oy + "px) scale(" + olc + "," + olcY + ")";
  }
  /* görsel koordinatı (dikey ekranda sahne 90° döner, görsel ölçeklenir) */
  function yr(el) {
    var r = el.getBoundingClientRect(), x, y, w, h;
    if (!cevir) { x = r.left; y = r.top; w = r.width; h = r.height; } else { x = r.top; y = H - r.left - r.width; w = r.height; h = r.width; }
    return { x: (x - ox) / olc, y: (y - oy) / olcY, w: w / olc, h: h / olcY };
  }
  function nokta(e) { var x = cevir ? e.clientY : e.clientX, y = cevir ? H - e.clientX : e.clientY; return { x: (x - ox) / olc, y: (y - oy) / olcY }; }
  var durumT = null;
  function durum(m, uzun) {
    var d = kok && kok.querySelector("#agmDurum"); if (!d) return;
    if (!m) { d.classList.remove("on"); return; }
    d.textContent = m; d.classList.add("on"); clearTimeout(durumT);
    if (g && g.tur === "okey" && !g.online) return; /* okey: mesaj görseldeki şeritte kalır */
    durumT = setTimeout(function () { d.classList.remove("on"); }, uzun ? 7000 : 3800);
  }
  function uc(html, from, to, sure, sinif) {
    return new Promise(function (bitti) {
      if (!from || !to || !ucus) { bitti(); return; }
      var el = document.createElement("div"); el.className = "agm-ucan " + (sinif || ""); el.innerHTML = html;
      el.style.width = to.w + "px"; el.style.height = to.h + "px";
      ucus.appendChild(el);
      var sx = from.x + from.w / 2 - to.w / 2, sy = from.y + from.h / 2 - to.h / 2, s0 = Math.max(0.35, Math.min(1.4, from.w / to.w));
      var dx = to.x, dy = to.y, tepe = Math.min(sy, dy) - Math.max(30, Math.abs(dx - sx) * 0.12);
      if (!el.animate) { el.remove(); bitti(); return; }
      var a = el.animate([
        { transform: "translate(" + sx + "px," + sy + "px) scale(" + s0 + ")" },
        { transform: "translate(" + (sx + dx) / 2 + "px," + tepe + "px) scale(" + ((s0 + 1) / 2 + 0.06) + ")", offset: 0.5 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(1)" }
      ], { duration: sure || 420, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" });
      a.onfinish = function () { el.remove(); bitti(); };
      setTimeout(function () { if (el.isConnected) { el.remove(); bitti(); } }, (sure || 420) + 300);
    });
  }
  function q(s) { return masaEl.querySelector(s); }
  function R(a) { return { x: a[0], y: a[1], w: a[2], h: a[3] }; }

  /* ---------- açma / kapama ---------- */
  function ac2(tur) {
    if (OYUNLAR.indexOf(tur) < 0) return;
    kur(); nesil++; sureDurdur();
    var eskiKok = document.getElementById("arena-table-modal"); if (eskiKok) { eskiKok.hidden = true; eskiKok.setAttribute("hidden", ""); }
    kok.hidden = false; yatayKilitle(); try { var de = document.documentElement; if (!document.fullscreenElement && de.requestFullscreen) de.requestFullscreen({ navigationUI: "hide" }).catch(function () {}); } catch (_) {}
    kok.className = "agm-" + tur;
    var src = "assets/masa-gercek/" + tur + ".webp?v=" + (tur === "poker" ? "2" : tur === "okey" ? "3" : "1");
    kok.querySelector(".agm-bg").src = src; kok.querySelector(".agm-bulanik").style.backgroundImage = "url(" + src + ")";
    olcu();
    try { history.pushState({ agm: tur }, "", location.pathname + location.search + "#masa-" + tur); } catch (_) {}
    if (tur === "batak") batakBasla(true); else if (tur === "poker") pokerBasla(true); else tasBasla(tur, true);
  }
  function kapat() {
    if (!kok) return;
    if (onIstek) onIstek = null;
    if (ON) onCik(true);
    nesil++; sureDurdur(); var tur = g && g.tur; g = null; kok.hidden = true; kilidiAc(); pencere(null); try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); } catch (_) {}
    try { window.dispatchEvent(new CustomEvent("arena:game-close", { detail: { id: tur } })); } catch (_) {}
  }
  function lobiyeDon() { if (ON) { onCik(); return; } nesil++; sureDurdur(); g = null; if (kok) kok.hidden = true; pencere(null); kapat(); }
  function yakinda(ad) { durum(ad + " bu masada henüz yok; yakında eklenecek."); }
  function tikla(e) {
    if (Date.now() < bkYut) { bkYut = 0; return; }
    var b = e.target.closest("[data-g]"); if (!b || !kok.contains(b)) return;
    var a = b.dataset.g;
    if (a === "oto") { otoDegistir(); return; }
    if (onTik(a, b)) return;
    if (a === "kapat") { lobiyeDon(); return; }
    if (a === "geri") { lobiyeDon(); return; }
    if (a === "menu") { menu(); return; }
    if (a === "tablo") { tablo(); return; }
    if (a === "ses") { try { if (window.Arena3D && window.Arena3D.setSfx) window.Arena3D.setSfx(!sesAcik()); } catch (_) {} menu(); return; }
    if (a === "yakinda") { yakinda(b.dataset.ad || "Bu bölüm"); return; }
    if (a === "pkapat") { pencere(null); return; }
    if (a === "yeniel") { pencere(null); yeni(false); return; }
    if (a === "yenioyun") { pencere(null); yeni(true); return; }
    if (a === "arkadas") { arkPanel(); return; }
    if (a === "aistek") { try { window.ArenaArkadas.istekAt(b.dataset.uid, b.dataset.ad); } catch (_) {} b.textContent = "⏳ İstek gönderildi"; b.disabled = true; return; }
    if (a === "aekle") { pencere(null); try { window.ArenaArkadas.ekle(); } catch (_) {} return; }
    if (a === "akabul" || a === "ared") { try { if (a === "akabul") window.ArenaArkadas.istekKabul(b.dataset.uid); else window.ArenaArkadas.istekRed(b.dataset.uid); } catch (_) {} setTimeout(arkPanel, 50); return; }
    if (!g) return;
    if (a === "profil") { profil(+b.dataset.p, b); return; }
    if (g.tur === "batak") batakTik(a, b); else if (g.tur === "poker") pokerTik(a, b); else tasTik(a, b);
  }
  function yeni(tam) { if (!g) return; if (g.online) { onSonraki(); return; } nesil++; sureDurdur(); if (g.tur === "batak") batakBasla(tam); else if (g.tur === "poker") pokerBasla(tam); else tasBasla(g.tur, tam); }
  function pencere(html) {
    var p = kok && kok.querySelector("#agmPencere"); if (!p) return;
    if (!html) { p.hidden = true; p.innerHTML = ""; return; }
    p.innerHTML = '<div class="agm-kutu">' + html + "</div>"; p.hidden = false;
  }
  function menu() {
    pencere("<h3>Masa Menüsü</h3><div class=\"agm-dugmeler dikey\"><button class=\"agm-btn\" data-g=\"tablo\">📊 Puan tablosu</button><button class=\"agm-btn\" data-g=\"ses\">" + (sesAcik() ? "🔊 Ses efektleri: Açık" : "🔇 Ses efektleri: Kapalı") + "</button>" + (g && g.online ? "<button class=\"agm-btn\" data-g=\"onpaylas\">📤 Oda kodunu paylaş (" + esc(g.online.kod) + ")</button><button class=\"agm-btn\" data-g=\"sohbet\">💬 Sohbet</button>" : (g && ON_OYUN[g.tur] ? "<button class=\"agm-btn altin\" data-g=\"onkur\">🌍 Online masa kur</button><button class=\"agm-btn\" data-g=\"onkodgir\">🔑 Kodla online masaya katıl</button>" : "") + "<button class=\"agm-btn\" data-g=\"yenioyun\">🔄 Yeni oyun</button>") + "<button class=\"agm-btn\" data-g=\"geri\">🏠 Masalara dön</button><button class=\"agm-btn altin\" data-g=\"pkapat\">Oyuna dön</button></div>");
  }
  function tablo() {
    if (!g) return;
    var n = g.tur === "poker" ? 5 : 4, sat = "";
    for (var p = 0; p < n; p++) {
      var t = g.tur === "poker" ? sayiYaz(g.p[p].fis) + " fiş" : g.toplam[p];
      sat += "<tr" + (p === 0 ? ' class="ben"' : "") + "><td>" + esc(p === 0 ? benimAdim() : ISIM(p)) + "</td><td>" + (g.sonEl ? g.sonEl[p] : "—") + "</td><td><b>" + t + "</b></td></tr>";
    }
    var not = g.tur === "yuzbir" ? "101'de düşük puan iyidir: bitiren −101, açamayan +202 ceza alır." : g.tur === "batak" ? "İhaleyi tutturan aldığı el kadar artı, tutturamayan ihalesi kadar eksi alır." : g.tur === "poker" ? "Fişlerin bu cihazda saklanır." : "Eli bitiren +1 galibiyet; okey atarak bitirirse +2.";
    pencere("<h3>Puan Tablosu · " + (g.elNo || 1) + ". el</h3><table class=\"agm-tablo\"><tr><th>Oyuncu</th><th>Son el</th><th>Toplam</th></tr>" + sat + "</table><p class=\"agm-not\">" + not + "</p><div class=\"agm-dugmeler\"><button class=\"agm-btn altin\" data-g=\"pkapat\">Kapat</button></div>");
  }

  /* ---------- süre ---------- */
  var sayac = null, sure = null, sureTik = null;
  function sureBaslat(p, sn, bitince) {
    sureDurdur();
    sure = { p: p, bas: Date.now(), sn: sn };
    sureCiz();
    sureTik = setInterval(sureCiz, 250);
    var n = nesil;
    if (bitince) sayac = setTimeout(function () { if (n === nesil) { sureDurdur(); bitince(); } }, sn * 1000);
  }
  function sureDurdur() { if (sayac) { clearTimeout(sayac); sayac = null; } if (sureTik) { clearInterval(sureTik); sureTik = null; } sure = null; sureCiz(); }
  function sureCiz() {
    if (!masaEl) return;
    masaEl.querySelectorAll(".agm-vurgu").forEach(function (v) {
      var p = +v.dataset.koltuk, on = !!(sure && sure.p === p);
      v.classList.toggle("on", on);
      if (on) { var kalan = Math.max(0, sure.sn - (Date.now() - sure.bas) / 1000); v.style.setProperty("--k", (kalan / sure.sn * 100).toFixed(1) + "%"); v.classList.toggle("az", sure.sn > 5 && kalan < 6); }
    });
    var sn = masaEl.querySelector("[data-sure]");
    if (sn) sn.textContent = sure && sure.p === 0 ? Math.ceil(Math.max(0, sure.sn - (Date.now() - sure.bas) / 1000)) : "—";
  }
  function vurguHtml(p, r, yuvarlak) { return '<div class="agm-vurgu' + (yuvarlak ? " yuv" : "") + '" data-koltuk="' + p + '" ' + bx(r) + "></div>"; }
  function balon(p, yazi) {
    var v = q('.agm-vurgu[data-koltuk="' + p + '"]'); if (!v) return;
    var r = yr(v), b = document.createElement("div"); b.className = "agm-balon"; b.textContent = yazi;
    b.style.left = (r.x + r.w / 2) + "px"; b.style.top = Math.max(10, r.y - 16) + "px";
    masaEl.appendChild(b);
    setTimeout(function () { b.classList.add("git"); }, 1300); setTimeout(function () { b.remove(); }, 1800);
  }
  function hs(r, a, ad, ek) { return '<button class="agm-hs" data-g="' + a + '"' + (ad ? ' data-ad="' + esc(ad) + '" aria-label="' + esc(ad) + '"' : "") + " " + bx(r) + (ek || "") + "></button>"; }
  function yazi(r, html, sinif) { return '<div class="agm-yazi ' + (sinif || "") + '" ' + bx(r) + ">" + html + "</div>"; }

  /* =====================================================================
     YERLEŞİM (görsel pikseli)
     ===================================================================== */
  var L = {
    okey: {
      tw: 86, th: 110, x0: 345, adim: 91, satir: [551, 671], kol: 13, durum: [935, 181],
      yigin: [[1382, 393, 95, 121], [1382, 168, 95, 121], [392, 168, 95, 121], [392, 393, 95, 121]],
      gosterge: [826, 223, 101, 133], deste: [941, 223, 103, 133], bitir: [847, 370, 176, 46],
      koltuk: [[776, 418, 104, 104, 1], [1625, 213, 110, 110, 1], [798, 30, 104, 104, 1], [140, 213, 110, 110, 1]],
      cift: [113, 598, 158, 152], seri: [1604, 598, 158, 152]
    },
    yuzbir: {
      tw: 76, th: 100, x0: 312, adim: 79, satir: [609, 716], kol: 16, durum: [748, 470],
      yigin: [[1620, 496, 73, 92], [1613, 93, 64, 82], [191, 93, 64, 82], [178, 496, 73, 92]],
      gosterge: [1198, 313, 82, 95], deste: [1198, 415, 82, 93],
      koltuk: [[745, 524, 382, 74], [1653, 193, 96, 296], [745, 7, 382, 80], [123, 193, 96, 296]],
      cift: [125, 615, 143, 190], seri: [1603, 615, 143, 190]
    },
    batak: {
      cw: 150, ch: 214, adim: 80, elY: 628, elX: 916, tcw: 112, tch: 160, durum: [935, 606],
      yer: [[879, 290], [1000, 222], [879, 160], [758, 222]],
      koltuk: [[861, 396, 148, 148, 1], [1478, 176, 148, 148, 1], [861, 6, 148, 148, 1], [231, 176, 148, 148, 1]],
      plaka: [[864, 546, 142, 52], [1486, 316, 134, 54], [868, 148, 134, 51], [240, 316, 132, 54]]
    },
    poker: {
      durum: [935, 600],
      av: [[1445, 362, 172, 172], [1303, 92, 168, 150], [396, 92, 168, 150], [250, 362, 176, 172]],
      pil: [[842, 768, 222, 47], [1442, 528, 190, 40], [1332, 240, 130, 40], [412, 240, 156, 40], [255, 528, 177, 40]],
      kart: [null, [1262, 472, 140, 100], [1232, 278, 136, 84], [498, 278, 136, 84], [468, 472, 144, 100]],
      bahis: [[880, 560], [1205, 440], [1190, 372], [620, 372], [610, 440]],
      benim: [[812, 610, 118, 152, -7], [925, 614, 118, 152, 6]]
    }
  };

  /* =====================================================================
     OKEY ve 101
     ===================================================================== */
  function tasHtml(t, ek) {
    if (!t) return "";
    var sahte = t.c === "joker", okey = !sahte && g && g.okey && t.c === g.okey.c && t.n === g.okey.n;
    return '<span class="agm-tas r-' + t.c + (okey ? " okey" : "") + (ek ? " " + ek : "") + '" aria-label="' + (sahte ? "Sahte okey" : t.n + " " + RENK_AD[t.c]) + '"><b>' + (sahte ? "✿" : t.n) + "</b><i></i></span>";
  }
  function deste() { var a = []; RENK.forEach(function (c) { for (var n = 1; n <= 13; n++) for (var k = 0; k < 2; k++) a.push({ c: c, n: n, id: c + n + "_" + k }); }); a.push({ c: "joker", n: 0, id: "s1" }, { c: "joker", n: 0, id: "s2" }); return karistir(a); }
  function tasBasla(tur, yeniOyun) {
    var eski = g && g.tur === tur && !yeniOyun ? g : null;
    var d = deste(), gi = d.findIndex(function (t) { return t.c !== "joker"; }), gosterge = d.splice(gi, 1)[0];
    var okey = { c: gosterge.c, n: gosterge.n === 13 ? 1 : gosterge.n + 1 };
    var lay = L[tur], taban = tur === "okey" ? 14 : 21, kol = lay.kol;
    var basla = eski ? (eski.baslayan + 1) % 4 : 0;
    var eller = [0, 1, 2, 3].map(function (p) { return d.splice(0, taban + (p === basla ? 1 : 0)); });
    g = {
      tur: tur, kol: kol, d: d, gosterge: gosterge, okey: okey, eller: eller, atilan: [[], [], [], []], sira: basla, baslayan: basla,
      cekti: true, ilkTur: true, raf: new Array(kol * 2).fill(null), secili: null, bitti: false, basZaman: Date.now(),
      acti: [false, false, false, false], ciftActi: [false, false, false, false], perler: [], yerdenAlinan: null,
      toplam: eski ? eski.toplam : [0, 0, 0, 0], elNo: eski ? eski.elNo + 1 : 1, sonEl: null, gecmis: eski ? eski.gecmis : []
    };
    rafaKoy(eller[0]); diz("seri", true);
    tasCiz();
    durum(basla === 0 ? "Sen başlıyorsun: " + eller[0].length + " taşın var. Bir taşı sağdaki yığına at." : ISIM(basla) + " başlıyor…");
    ses("tas");
    tasDongu(nesil);
  }
  function el0() { return g.raf.filter(Boolean); }
  function rafaKoy(tiles) { g.raf = new Array(g.kol * 2).fill(null); tiles.forEach(function (t, i) { g.raf[i] = t; }); }
  function bosYuva(tercih) {
    if (tercih != null && tercih >= 0 && !g.raf[tercih]) return tercih;
    var son = -1; g.raf.forEach(function (t, i) { if (t) son = i; });
    for (var i = son + 1; i < g.raf.length; i++) if (!g.raf[i]) return i;
    return g.raf.indexOf(null);
  }
  function diz(tur, sessiz) {
    var el = el0(), gruplar = [];
    if (tur === "cift") { var r = C.ciftler(el, g.okey); gruplar = r.pairs.slice(); gruplar.push(r.left.slice().sort(sirala)); }
    else {
      var rs = C.coz(el, g.okey, g.tur === "yuzbir" && !g.acti[0] ? "points" : "cover");
      gruplar = rs.sets.map(function (s) { return sirali(s); });
      gruplar.sort(function (a, b) { return b.length - a.length; });
      gruplar.push(rs.left.slice().sort(sirala));
    }
    var raf = new Array(g.kol * 2).fill(null), k = g.kol, pos = 0, sigmadi = false;
    gruplar.forEach(function (gr, gi) {
      if (!gr.length) return;
      var sonGrup = gi === gruplar.length - 1, satirSonu = pos < k ? k : 2 * k;
      if (!sonGrup && pos + gr.length > satirSonu && pos < k) pos = k;
      gr.forEach(function (t) { while (pos < raf.length && raf[pos]) pos++; if (pos < raf.length) raf[pos++] = t; else sigmadi = true; });
      if (!sonGrup) pos++;
    });
    if (sigmadi || raf.filter(Boolean).length !== el.length) rafaKoy(el.slice().sort(sirala)); else g.raf = raf;
    g.secili = null;
    if (!sessiz) { tasCiz(); ses("tas"); durum(tur === "cift" ? "Çiftler yan yana dizildi." : "Taşlar seri ve gruplara göre dizildi."); }
  }
  function sirali(set) { var v = C.gecerli(set, g.okey); return v ? v.sira : set; }
  function sirala(a, b) { var o = { red: 0, blue: 1, black: 2, yellow: 3, joker: 4 }; return (o[a.c] - o[b.c]) || (a.n - b.n); }
  function oncekiOyuncu(p) { return (p + 3) % 4; }
  function yigUst(p) { var a = g.atilan[p]; return a[a.length - 1] || null; }
  function sureMetni() { var s = Math.floor((Date.now() - (g.basZaman || Date.now())) / 1000); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }

  function tasCiz() {
    if (!g) return;
    var lay = L[g.tur], yuzbir = g.tur === "yuzbir", benimSira = g.sira === 0 && !g.bitti, h = "";
    var tasStil = "--tw:" + lay.tw + "px;--th:" + lay.th + "px";
    /* koltuk vurguları */
    lay.koltuk.forEach(function (r, p) { h += vurguHtml(p, r, r[4]); });
    /* üst çubuk ve isim plakaları */
    if (yuzbir) {
      h += yazi([278, 20, 96, 44], sayiYaz(altin()), "sayi") + yazi([536, 20, 100, 44], '<span data-saat>' + sureMetni() + "</span>", "sayi");
      h += yazi([862, 530, 150, 38], esc(benimAdim()), "isim");
      h += hs([95, 8, 85, 68], "geri") + hs([1405, 8, 110, 68], "yakinda", "Market") + hs([1535, 8, 95, 68], "yakinda", "Sohbet") + hs([1655, 8, 110, 68], "menu", "Menü");
      h += hs([1178, 92, 118, 212], "yakinda", "Masa ayarları");
      /* kalan taş ve süre balonu */
      h += yazi([1219, 449, 42, 42], String(g.d.length), "agm-sayac");
      h += yazi([1212, 528, 66, 38], "—", "agm-balonsayi").replace("<div ", "<div data-sure ");
      /* taş sayıları ve açma durumu plakalarda */
      /* puan tablosu paneli: 4 sütun */
      var ad = [benimAdim().slice(0, 4), "M55", "Osm", "M63"], tb = '<div class="agm-skor">';
      [0, 1, 2, 3].forEach(function (p) {
        tb += '<div class="agm-skork' + (p === 0 ? " ben" : "") + '"><b>' + esc(ad[p]) + "</b>" + g.gecmis.slice(-9).map(function (e) { return "<span>" + e[p] + "</span>"; }).join("") + "<em>" + g.toplam[p] + "</em></div>";
      });
      h += '<div class="agm-skorkutu" ' + bx([1312, 96, 218, 416]) + ">" + tb + "</div></div>";
      /* el aç / geri koy */
      if (benimSira && g.cekti) h += '<button class="agm-btn altin agm-mutlak" data-g="ac" ' + bx([1312, 528, 140, 60]) + ">" + (g.acti[0] ? "PER AÇ" : "EL AÇ") + "</button>";
      if (benimSira && g.yerdenAlinan) h += '<button class="agm-btn agm-mutlak" data-g="gerikoy" ' + bx([1460, 528, 140, 60]) + ">GERİ KOY</button>";
    } else {
      h += yazi([240, 48, 98, 46], sayiYaz(puanim()), "sayi") + yazi([484, 48, 126, 46], sayiYaz(altin()), "sayi");
      h += yazi([888, 446, 196, 52], esc(benimAdim()), "isim");
      h += hs([33, 33, 86, 72], "geri") + hs([1432, 35, 130, 75], "arkadas", "Arkadaşlar") + hs([1575, 35, 130, 75], "sohbet", "Sohbet") + hs([1715, 35, 122, 75], "menu", "Ayarlar");
      h += yazi([992, 320, 50, 32], String(g.d.length), "agm-sayac kucuk");
      h += '<button class="agm-hs agm-bitirhs' + (benimSira && g.cekti && el0().length === 15 ? " on" : "") + '" data-g="bitir" data-hedef="bitir" ' + bx(lay.bitir) + ' aria-label="Bitir"></button>';
      h += yazi([1590, 362, 170, 28], g.toplam[1] ? "🏆 " + g.toplam[1] : "", "mini") + yazi([115, 362, 170, 28], g.toplam[3] ? "🏆 " + g.toplam[3] : "", "mini");
    }
    h += hs(lay.cift, "cift", "Çift diz") + hs(lay.seri, "seri", "Seri diz");
    (KOLTUK_HS[g.tur] || lay.koltuk).forEach(function (r, p) { h += hs(r, "profil", (p ? ISIM(p) : benimAdim()) + " profili", ' data-p="' + p + '"'); });
    /* atılan yığınları */
    lay.yigin.forEach(function (r, p) {
      var ust = yigUst(p), alinabilir = benimSira && !g.cekti && p === 3 && ust;
      var olcek = "--tw:" + r[2] + "px;--th:" + r[3] + "px";
      h += '<div class="agm-yigin' + (ust ? "" : " bos") + (alinabilir ? " aktif" : "") + (p === 0 && benimSira && g.cekti ? " hedef" : "") + '" data-yigin="' + p + '"' + (alinabilir ? ' data-g="al"' : "") + " " + bx(r, olcek) + ">" +
        (g.atilan[p].length > 1 ? '<span class="agm-alt-tas"></span>' : "") + (ust ? tasHtml(ust) : "") + "</div>";
    });
    /* gösterge + deste */
    var gr = lay.gosterge, dr = lay.deste, cekebilir = benimSira && !g.cekti;
    h += '<div class="agm-gost" ' + bx(gr, "--tw:" + gr[2] + "px;--th:" + gr[3] + "px") + ">" + tasHtml(g.gosterge) + "</div>";
    h += '<div class="agm-deste' + (cekebilir ? " aktif" : "") + (benimSira && g.cekti && el0().length === 15 && g.tur === "okey" ? " bitirhedef" : "") + '" data-g="cek" data-hedef="' + (g.tur === "okey" ? "bitir" : "") + '" ' + bx(dr) + ' aria-label="Ortadan taş çek"></div>';
    /* 101: perler */
    if (yuzbir) {
      var satirlar = [0, 1, 2, 3].map(function (p) {
        var ps = g.perler.map(function (pr, i) { return { pr: pr, i: i }; }).filter(function (x) { return x.pr.sahip === p; });
        if (!ps.length) return "";
        return '<div class="agm-persatir"><em>' + esc(p ? ISIM(p) : benimAdim()) + "</em>" + ps.map(function (x) { return '<div class="agm-per" data-per="' + x.i + '" data-g="isle" data-hedef="per">' + x.pr.taslar.map(function (t) { return tasHtml(t); }).join("") + "</div>"; }).join("") + "</div>";
      }).join("");
      h += '<div class="agm-perler' + (satirlar ? " dolu" : "") + '" ' + bx([345, 100, 805, 408], "--tw:36px;--th:47px") + ">" + satirlar + "</div>";
    }
    /* ıstaka */
    for (var i = 0; i < g.kol * 2; i++) {
      var satir = i < g.kol ? 0 : 1, kx = lay.x0 + (i % g.kol) * lay.adim, t = g.raf[i];
      h += '<span class="agm-yuva" data-yuva="' + i + '" ' + bx([Math.round(kx), lay.satir[satir], lay.tw, lay.th], tasStil) + ">" + (t ? '<span class="agm-rt" data-id="' + t.id + '">' + tasHtml(t, g.secili === t.id ? "secili" : "") + "</span>" : "") + "</span>";
    }
    masaEl.innerHTML = h;
    sureCiz();
  }
  setInterval(function () { if (g && acik() && g.tur === "yuzbir" && !g.bitti) { var s = masaEl.querySelector("[data-saat]"); if (s) s.textContent = sureMetni(); } }, 1000);

  function tasTik(a, b) {
    if (g.bitti) return;
    if (a === "seri" || a === "cift") { diz(a); return; }
    var benim = g.sira === 0;
    if (a === "cek" && benim && !g.cekti) { cek("deste"); return; }
    if (a === "cek" && benim && g.cekti && g.tur === "okey" && g.secili) { bitirDene(g.secili); return; }
    if (a === "al" && benim && !g.cekti) { cek("yigin"); return; }
    if (a === "bitir" && benim) { if (g.secili) bitirDene(g.secili); else durum("Bitirmek için bir taş seç (ya da taşı ortadaki desteye sürükle)."); return; }
    if (a === "ac" && benim) { perAc(); return; }
    if (a === "gerikoy" && benim) { geriKoy(); return; }
    if (a === "isle" && benim && g.secili) { isle(g.secili, +b.dataset.per); return; }
  }
  var tasBekleyen = null;
  function cek(kaynak, yuva) {
    if (g.online) { onCek(kaynak, yuva); return; }
    var t, fromEl;
    if (kaynak === "yigin") { t = g.atilan[3].pop(); fromEl = q('[data-yigin="3"]'); if (!t) return; if (g.tur === "yuzbir") g.yerdenAlinan = t.id; }
    else { t = g.d.pop(); fromEl = q(".agm-deste"); if (!t) return; }
    var from = fromEl ? yr(fromEl) : null, i = bosYuva(yuva); if (i < 0) return;
    g.raf[i] = t; g.cekti = true; g.secili = null;
    tasCiz();
    var hedef = q('[data-id="' + t.id + '"]');
    if (hedef) { hedef.style.visibility = "hidden"; uc(tasHtml(t), from, yr(hedef), 380).then(function () { hedef.style.visibility = ""; ses("tas"); }); }
    durum(g.tur === "yuzbir" && kaynak === "yigin" ? "Yerden aldığın taşla açmalı ya da işlemelisin. Sonra bir taş at." : "Taşını çektin. Şimdi bir taşı sağdaki yığına at" + (g.tur === "okey" ? " ya da ortadaki desteye atarak bitir." : "."));
  }
  function geriKoy() {
    if (!g.yerdenAlinan) return;
    var i = g.raf.findIndex(function (t) { return t && t.id === g.yerdenAlinan; });
    if (i < 0) { g.yerdenAlinan = null; return; }
    g.atilan[3].push(g.raf[i]); g.raf[i] = null; g.yerdenAlinan = null; g.cekti = false; tasCiz(); durum("Taş geri kondu. Ortadan çekebilirsin.");
  }
  function at(id) {
    if (g.sira !== 0 || !g.cekti || g.bitti) return;
    if (g.online) { onAt(id); return; }
    var i = g.raf.findIndex(function (t) { return t && t.id === id; }); if (i < 0) return;
    if (g.tur === "yuzbir" && g.yerdenAlinan) {
      if (g.yerdenAlinan === id) { durum("Yerden aldığın taşı geri atamazsın. Kullan ya da 'Geri koy'."); return; }
      if (g.raf.some(function (t) { return t && t.id === g.yerdenAlinan; })) { durum("Yerden aldığın taşı kullanmadan taş atamazsın: açarken ya da işlerken kullan."); return; }
    }
    var t = g.raf[i], from = yr(q('[data-id="' + id + '"]'));
    g.raf[i] = null; g.atilan[0].push(t); g.secili = null; g.yerdenAlinan = null; sureDurdur();
    g.sira = -1; tasCiz();
    var hedef = q('[data-yigin="0"] .agm-tas');
    if (hedef) { hedef.style.visibility = "hidden"; uc(tasHtml(t), from, yr(hedef), 320).then(function () { hedef.style.visibility = ""; ses("tas"); }); }
    if (g.tur === "yuzbir" && el0().length === 0) { elBitti(0, false); return; }
    if (tasBekleyen) { var f = tasBekleyen; tasBekleyen = null; f(); }
  }
  function bitirDene(id) {
    if (g && g.online) { if (g.sira === 0 && g.cekti) onBitir(id); return; }
    if (g.tur !== "okey" || g.sira !== 0 || !g.cekti) return;
    var el = el0(); if (el.length !== 15) { durum("Bitirmek için önce taş çekmelisin."); return; }
    var t = el.find(function (x) { return x.id === id; }), kalan = el.filter(function (x) { return x.id !== id; });
    var sonuc = C.okeyBitti(kalan, g.okey);
    if (!sonuc) { durum("Henüz bitmedi: kalan 14 taşın tamamı seri/grup ya da 7 çift olmalı."); sallama(id); return; }
    var i = g.raf.findIndex(function (x) { return x && x.id === id; }), from = yr(q('[data-id="' + id + '"]'));
    g.raf[i] = null; sureDurdur();
    var okeyAtti = t.c === g.okey.c && t.n === g.okey.n;
    uc(tasHtml(t), from, yr(q(".agm-deste")), 360).then(function () { elBitti(0, okeyAtti, sonuc); });
  }
  /* ---------- oyuncu kartı (büyüyen profil) ve arkadaşlar ---------- */
  var KOLTUK_HS = { okey: [[776, 418, 320, 104], [1585, 210, 175, 150], [798, 28, 300, 104], [118, 210, 175, 150]] };
  function adHash(ad) { var h = 7; ad = String(ad || ""); for (var i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) % 1000003; return h; }
  var GORSEL_OY = { Deniz06: [27900000, 35], Kadir61: [36700000, 38], Beltre61: [18450000, 24] }; /* masa görselindeki değerler */
  function oyuncuFis(p) { if (p === 0) return altin(); if (g && g.fis && g.fis[p] != null) return g.fis[p]; if (GORSEL_OY[ISIM(p)]) return GORSEL_OY[ISIM(p)][0]; var h = adHash(ISIM(p)); return 25000 + (h % 190) * 1000 + (h % 7) * 250; }
  function oyuncuSeviye(p) { return p === 0 ? seviye() : GORSEL_OY[ISIM(p)] ? GORSEL_OY[ISIM(p)][1] : 10 + adHash(ISIM(p)) % 35; }
  function fisKuleleri(n) {
    var den = [[100000, "#7b2fd0"], [10000, "#1d4fd8"], [1000, "#d01f2a"], [100, "#18a04a"]], h = "";
    den.forEach(function (d) { var k = Math.min(10, Math.floor(n / d[0])); n %= d[0]; var c = ""; for (var j = 0; j < k; j++) c += '<i style="bottom:' + j * 5 + "px;background:" + d[1] + '"></i>'; h += '<span class="agm-kule" style="height:' + (14 + k * 5) + 'px">' + c + "</span>"; });
    return '<div class="agm-kuleler">' + h + "</div>";
  }
  function profil(p, b) {
    var lay = L[g.tur], r = lay.koltuk[p], img = kok.querySelector(".agm-bg"), src = img ? img.src : "";
    var B = 132, k = B / Math.max(r[2], r[3]), ad = p ? ISIM(p) : benimAdim(), cevrim = g.kisiL && g.kisiL[p], fis = cevrim && (!g.fis || g.fis[p] == null) ? 0 : oyuncuFis(p);
    var foto = cevrim ? '<div class="agm-pfoto yuv agm-pharf" style="width:' + B + 'px;height:' + B + 'px;background:' + renkAd(ad) + '">' + esc(String(ad).charAt(0).toLocaleUpperCase("tr-TR")) + '</div>' : '<div class="agm-pfoto' + (r[4] ? " yuv" : "") + '" style="width:' + Math.round(r[2] * k) + "px;height:" + Math.round(r[3] * k) + "px;background-image:url(" + JSON.stringify(src).replace(/"/g, "&quot;") + ");background-size:" + Math.round(AW * k) + "px " + Math.round(AH * k) + "px;background-position:" + Math.round(-r[0] * k) + "px " + Math.round(-r[1] * k) + 'px"></div>';
    var alt = p === 0 ? '<button class="agm-btn altin" data-g="arkadas">👥 Arkadaşlarım</button>'
      : cevrim && cevrim.uid ? (window.ArenaArkadas && ArenaArkadas.arkadasMi(cevrim.uid) ? '<button class="agm-btn" disabled>✓ Arkadaşsınız</button>' : '<button class="agm-btn altin" data-g="aistek" data-uid="' + esc(cevrim.uid) + '" data-ad="' + esc(ad) + '">' + (window.ArenaArkadas && ArenaArkadas.gonderildi(cevrim.uid) ? "⏳ İstek gönderildi" : "👥 Arkadaşlık isteği gönder") + "</button>")
      : '<p class="agm-not">🤖 Bu koltukta bilgisayar oyuncusu var. Gerçek oyunculara istek göndermek için:</p><button class="agm-btn altin" data-g="aekle">👥 Arkadaş ekle</button>';
    pencere('<div class="agm-profil">' + foto + '<span class="agm-plvl">' + (g.online ? (g.botL[p] ? "🤖 Bot" : "🌐 Online") : "⭐ " + oyuncuSeviye(p)) + "</span><h3>" + esc(ad) + "</h3>" +
      '<div class="agm-fiskutu">' + fisKuleleri(fis) + '<div><b><i class="agm-coin"></i>' + (cevrim && (!g.fis || g.fis[p] == null) ? "—" : sayiYaz(fis)) + "</b><small>çip</small></div></div>" +
      '<div class="agm-pstat"><span><b>' + (g.toplam ? g.toplam[p] : 0) + "</b>bu masada galibiyet</span><span><b>" + (g.elNo || 1) + "</b>el</span></div>" +
      '<div class="agm-dugmeler">' + alt + '<button class="agm-btn" data-g="pkapat">Kapat</button></div></div>');
    var kutu = kok.querySelector(".agm-kutu");
    if (kutu && kutu.animate && b) { var rr = yr(b), sx = ox + (rr.x + rr.w / 2) * olc, sy = oy + (rr.y + rr.h / 2) * olcY; kutu.animate([{ transform: "translate(" + (sx - W / 2) + "px," + (sy - H / 2) + "px) scale(.15)", opacity: 0.2 }, { transform: "none", opacity: 1 }], { duration: 360, easing: "cubic-bezier(.2,1.25,.4,1)" }); }
    ses("fis");
  }
  function arkPanel() {
    var A = window.ArenaArkadas;
    if (!A) { pencere('<h3>👥 Arkadaşlar</h3><p class="agm-not">Arkadaş listesi şu an yüklenemedi.</p><div class="agm-dugmeler"><button class="agm-btn" data-g="pkapat">Kapat</button></div>'); return; }
    var gel = A.gelenIstekler(), lst = A.liste(), h = '<h3>👥 Arkadaşlar</h3><div class="agm-ark" data-arkpanel>';
    if (gel.length) h += "<em>Gelen istekler</em>" + gel.map(function (x) { return '<div class="agm-arks"><b>' + esc(x.ad || "Oyuncu") + '</b><button class="agm-btn altin" data-g="akabul" data-uid="' + esc(x.uid) + '">Kabul</button><button class="agm-btn" data-g="ared" data-uid="' + esc(x.uid) + '">Reddet</button></div>'; }).join("");
    h += "<em>Arkadaşlarım (" + lst.length + ")</em>" + (lst.length ? lst.map(function (f) { return '<div class="agm-arks"><b>' + esc(f.ad) + "</b><small" + (f.on ? ' class="on">● Çevrimiçi' : ">○ Çevrimdışı") + "</small></div>"; }).join("") : '<p class="agm-not">Henüz arkadaşın yok. Kullanıcı adıyla istek gönderebilirsin.</p>');
    h += '</div><div class="agm-dugmeler"><button class="agm-btn altin" data-g="aekle">➕ Arkadaş ekle</button><button class="agm-btn" data-g="pkapat">Kapat</button></div>';
    pencere(h);
    if (!arkPanel.yeni || Date.now() - arkPanel.yeni > 8000) { arkPanel.yeni = Date.now(); try { A.yenile(true); } catch (_) {} }
  }
  document.addEventListener("arena-arkadas", function () { if (kok && kok.querySelector("[data-arkpanel]")) arkPanel(); });
  function sallama(id) { var el = q('[data-id="' + id + '"]'); if (el && el.animate) el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-7px)" }, { transform: "translateX(7px)" }, { transform: "translateX(0)" }], { duration: 260 }); }
  function rafGruplari() {
    var gr = [], k = g.kol;
    [0, 1].forEach(function (satir) {
      var cur = [];
      for (var i = satir * k; i < satir * k + k; i++) { var t = g.raf[i]; if (t) cur.push(t); else { if (cur.length) gr.push(cur); cur = []; } }
      if (cur.length) gr.push(cur);
    });
    return gr;
  }
  function perAc() {
    if (g.tur !== "yuzbir" || !g.cekti) return;
    var gruplar = rafGruplari(), perler = [], ciftler = [], puan = 0;
    gruplar.forEach(function (gr) {
      var v = C.gecerli(gr, g.okey); if (v) { perler.push(v); puan += v.puan; }
      else if (gr.length === 2 && C.ciftMi(gr, g.okey)) ciftler.push(gr);
      else if (gr.length % 2 === 0 && gr.length > 2) { var tamam = true, cs = []; for (var i = 0; i < gr.length; i += 2) { if (C.ciftMi([gr[i], gr[i + 1]], g.okey)) cs.push([gr[i], gr[i + 1]]); else tamam = false; } if (tamam) ciftler = ciftler.concat(cs); }
    });
    if (!g.acti[0]) {
      if (ciftler.length >= 5 && ciftler.length * 2 >= perler.reduce(function (s, v) { return s + v.sira.length; }, 0)) { koy(ciftler.map(function (c) { return { sira: c }; }), true); return; }
      if (puan < 101) { durum(perler.length ? "Dizdiğin perlerin toplamı " + puan + ". Açmak için 101 gerekir (ya da 5 çift)." : "Açmak için ıstakada perleri aralarında boşluk bırakarak diz. 'Seri diz' yardımcı olur.", true); return; }
      koy(perler, false); return;
    }
    if (g.ciftActi[0]) { if (!ciftler.length) { durum("Çiftle açtın: yalnızca çift ekleyebilirsin."); return; } koy(ciftler.map(function (c) { return { sira: c }; }), true); return; }
    if (!perler.length) { durum("Istakada geçerli per yok. Perleri boşlukla ayırarak diz."); return; }
    koy(perler, false);
    function koy(liste, cift) {
      var tumu = []; liste.forEach(function (v) { tumu = tumu.concat(v.sira); });
      var kaynaklar = tumu.map(function (t) { var e = q('[data-id="' + t.id + '"]'); return e ? yr(e) : null; });
      tumu.forEach(function (t) { var i = g.raf.findIndex(function (x) { return x && x.id === t.id; }); if (i >= 0) g.raf[i] = null; });
      liste.forEach(function (v) { g.perler.push({ sahip: 0, taslar: v.sira.slice(), cift: !!cift }); });
      var ilk = !g.acti[0];
      g.acti[0] = true; if (cift && ilk) g.ciftActi[0] = true;
      if (g.yerdenAlinan && tumu.some(function (t) { return t.id === g.yerdenAlinan; })) g.yerdenAlinan = null;
      tasCiz(); ucusPerlere(tumu, kaynaklar);
      durum(ilk ? (cift ? liste.length + " çiftle elini açtın!" : liste.reduce(function (s, v) { return s + v.puan; }, 0) + " puanla elini açtın!") + " Şimdi bir taş at." : "Per eklendi.");
      ses("kazan");
      if (el0().length === 0) elBitti(0, false);
    }
  }
  function ucusPerlere(tumu, kaynaklar) {
    var hedefler = Array.from(masaEl.querySelectorAll(".agm-per .agm-tas"));
    tumu.forEach(function (t, k) {
      var et = t.c === "joker" ? "Sahte okey" : t.n + " " + RENK_AD[t.c];
      var hedef = hedefler.find(function (h) { return h.dataset.uc !== "1" && h.getAttribute("aria-label") === et; });
      if (!hedef || !kaynaklar[k]) return; hedef.dataset.uc = "1"; hedef.style.visibility = "hidden";
      setTimeout(function () { uc(tasHtml(t), kaynaklar[k], yr(hedef), 380).then(function () { hedef.style.visibility = ""; }); }, k * 40);
    });
  }
  function isle(id, perNo) {
    if (g.tur !== "yuzbir" || g.sira !== 0 || !g.cekti) return;
    if (!g.acti[0]) { durum("İşlemek için önce elini açmalısın."); return; }
    var per = g.perler[perNo]; if (!per) return;
    var i = g.raf.findIndex(function (x) { return x && x.id === id; }); if (i < 0) return;
    var t = g.raf[i];
    if (per.cift) { durum("Çiftlere taş işlenmez."); return; }
    var v = C.gecerli(per.taslar.concat([t]), g.okey);
    if (!v) { durum("Bu taş o pere uymuyor."); sallama(id); return; }
    var from = yr(q('[data-id="' + id + '"]'));
    g.raf[i] = null; per.taslar = v.sira; g.secili = null;
    if (g.yerdenAlinan === id) g.yerdenAlinan = null;
    tasCiz(); ucusPerlere([t], [from]); ses("tas");
    durum("Taş işlendi." + (el0().length ? " Devam et ya da bir taş at." : ""));
    if (el0().length === 0) elBitti(0, false);
  }
  function otomatikOyna() {
    if (!g || g.sira !== 0 || g.bitti) return;
    if (!g.cekti) cek("deste");
    setTimeout(function () {
      if (!g || g.sira !== 0) return;
      if (g.yerdenAlinan) geriKoy();
      if (!g.cekti) cek("deste");
      var el = el0(); if (!el.length) return;
      var t = enKotu(el, g.tur === "yuzbir" ? "points" : "cover");
      durum("Süre doldu: otomatik oynandı."); at(t.id);
    }, 500);
  }
  function enKotu(el, mod) {
    var enI = null, enP = -Infinity;
    el.forEach(function (t) { if (t.c === g.okey.c && t.n === g.okey.n) return; if (t.c === "joker") return; var p = C.puanla(el.filter(function (x) { return x !== t; }), g.okey, mod); if (p > enP) { enP = p; enI = t; } });
    return enI || el[el.length - 1];
  }
  async function tasDongu(n) {
    while (g && n === nesil && !g.bitti) {
      if (g.d.length === 0) { elBitti(-1, false); return; }
      var p = g.sira;
      if (p === 0 || p === -1) {
        g.sira = 0;
        if (!g.ilkTur || g.baslayan !== 0) g.cekti = false;
        g.ilkTur = false;
        tasCiz(); sureBaslat(0, SURE, otomatikOyna);
        if (!g.cekti) durum(yigUst(3) ? "Sıra sende: ortadan çek ya da " + ISIM(3) + " adlı oyuncunun attığı taşı al." : "Sıra sende: ortadan taş çek.");
        await new Promise(function (r) { tasBekleyen = r; });
        if (!g || n !== nesil || g.bitti) return;
        g.sira = 1;
      } else {
        await botTas(p, n);
        if (!g || n !== nesil || g.bitti) return;
        g.ilkTur = false;
        g.sira = (p + 1) % 4;
        if (g.sira === 0) g.cekti = false;
      }
      await bekle(120);
    }
  }
  function koltukRect(p) { var v = q('.agm-vurgu[data-koltuk="' + p + '"]'); return v ? yr(v) : null; }
  async function botTas(p, n) {
    tasCiz(); sureBaslat(p, 1.6);
    await bekle(650 + Math.random() * 500); if (!g || n !== nesil) return;
    var el = g.eller[p], mod = g.tur === "yuzbir" ? "points" : "cover";
    var ilk = g.ilkTur && g.baslayan === p;
    if (!ilk) {
      var onc = oncekiOyuncu(p), ust = yigUst(onc), al = false;
      if (ust) {
        if (g.tur === "okey") { var simdi = C.puanla(el, g.okey, mod), sonra = enIyiSonra(el.concat([ust]), mod); al = sonra > simdi + 6; }
        else if (g.acti[p]) al = isleyebilir(ust) || C.coz(el.concat([ust]), g.okey, "cover").sets.some(function (s) { return s.indexOf(ust) >= 0; });
        else al = C.coz(el.concat([ust]), g.okey, "points").score >= 101 && C.coz(el, g.okey, "points").score < 101;
      }
      var fromEl = al ? q('[data-yigin="' + onc + '"]') : q(".agm-deste"), from = fromEl ? yr(fromEl) : null;
      var t = al ? g.atilan[onc].pop() : g.d.pop();
      if (!t) { elBitti(-1, false); return; }
      el.push(t); tasCiz();
      var hr = koltukRect(p), ref = L[g.tur];
      await uc(al ? tasHtml(t) : '<span class="agm-arka"></span>', from, hr ? { x: hr.x + hr.w / 2 - ref.tw / 2, y: hr.y + hr.h / 2 - ref.th / 2, w: ref.tw, h: ref.th } : null, 420); ses("tas");
      if (al) durum(ISIM(p) + ", " + (onc === 0 ? "senin attığın" : ISIM(onc) + " adlı oyuncunun attığı") + " taşı aldı.");
      await bekle(350 + Math.random() * 350); if (!g || n !== nesil) return;
    }
    if (g.tur === "okey") {
      for (var i = 0; i < el.length; i++) {
        var kalan = el.filter(function (_, k) { return k !== i; }), s = C.okeyBitti(kalan, g.okey);
        if (s) {
          var bt = el.splice(i, 1)[0], kr = koltukRect(p);
          await uc(tasHtml(bt), kr, yr(q(".agm-deste")), 420);
          elBitti(p, bt.c === g.okey.c && bt.n === g.okey.n, s); return;
        }
      }
    } else {
      var degisti = false;
      if (!g.acti[p]) {
        var rp = C.coz(el, g.okey, "points"), rc = C.ciftler(el, g.okey);
        if (rp.score >= 101) { perKoy(p, rp.sets); g.acti[p] = true; degisti = true; durum(ISIM(p) + " " + rp.score + " puanla elini açtı!"); balon(p, "Açtı · " + rp.score); }
        else if (rc.pairs.length >= 6) { rc.pairs.forEach(function (c) { g.perler.push({ sahip: p, taslar: c, cift: true }); c.forEach(function (t) { el.splice(el.indexOf(t), 1); }); }); g.acti[p] = true; g.ciftActi[p] = true; degisti = true; durum(ISIM(p) + " çiftle açtı!"); balon(p, "Çift açtı"); }
      } else {
        if (!g.ciftActi[p]) { var rr = C.coz(el, g.okey, "cover"); if (rr.sets.length) { perKoy(p, rr.sets); degisti = true; } }
        else { var cc = C.ciftler(el, g.okey); cc.pairs.forEach(function (c) { g.perler.push({ sahip: p, taslar: c, cift: true }); c.forEach(function (t) { el.splice(el.indexOf(t), 1); }); degisti = true; }); }
      }
      if (g.acti[p]) {
        var bulundu = true;
        while (bulundu && el.length > 1) {
          bulundu = false;
          for (var j = 0; j < el.length && !bulundu; j++) {
            for (var k2 = 0; k2 < g.perler.length; k2++) {
              var pr = g.perler[k2]; if (pr.cift) continue;
              var v = C.gecerli(pr.taslar.concat([el[j]]), g.okey);
              if (v) { pr.taslar = v.sira; el.splice(j, 1); bulundu = true; degisti = true; break; }
            }
          }
        }
      }
      if (degisti) { tasCiz(); ses("tas"); await bekle(700); if (!g || n !== nesil) return; }
      if (el.length === 0) { elBitti(p, false); return; }
    }
    var atT = enKotu(el, mod);
    // Zorluk (sahip 2026-12-19): Kolay/Orta botlar arada rastgele (okey olmayan) taş atar
    if (window.ArenaZorluk && window.ArenaZorluk.sapma(g.tur)) { var adaylar = el.filter(function (x) { return !(g.okey && x.c === g.okey.c && x.n === g.okey.n); }); if (adaylar.length) atT = adaylar[Math.floor(Math.random() * adaylar.length)]; }
    el.splice(el.indexOf(atT), 1); g.atilan[p].push(atT);
    var from2 = koltukRect(p);
    tasCiz();
    var hed = q('[data-yigin="' + p + '"] .agm-tas');
    if (hed) { hed.style.visibility = "hidden"; await uc(tasHtml(atT), from2, yr(hed), 380); if (hed.isConnected) hed.style.visibility = ""; }
    ses("tas");
    if (g.tur === "yuzbir" && el.length === 0) { elBitti(p, false); return; }
  }
  function perKoy(p, sets) { var el = g.eller[p]; sets.forEach(function (s) { var v = C.gecerli(s, g.okey); g.perler.push({ sahip: p, taslar: v ? v.sira : s, cift: false }); s.forEach(function (t) { var i = el.indexOf(t); if (i >= 0) el.splice(i, 1); }); }); }
  function isleyebilir(t) { return g.perler.some(function (pr) { return !pr.cift && C.gecerli(pr.taslar.concat([t]), g.okey); }); }
  function enIyiSonra(el, mod) { var m = -Infinity; el.forEach(function (t) { m = Math.max(m, C.puanla(el.filter(function (x) { return x !== t; }), g.okey, mod)); }); return m; }
  function tasDeger(t) { if (t.c === "joker") return g.okey.n; if (t.c === g.okey.c && t.n === g.okey.n) return 101; return t.n; }
  function elBitti(kazanan, okeyAtti, sekil) {
    if (!g || g.bitti) return;
    g.bitti = true; sureDurdur(); tasBekleyen = null;
    var son = [0, 0, 0, 0], baslik, alt = "";
    var eller = [el0(), g.eller[1], g.eller[2], g.eller[3]];
    if (g.tur === "okey") {
      if (kazanan >= 0) { son[kazanan] = okeyAtti ? 2 : 1; g.toplam[kazanan] += son[kazanan]; }
      baslik = kazanan < 0 ? "Taşlar bitti · El berabere" : kazanan === 0 ? "Tebrikler, eli bitirdin!" : ISIM(kazanan) + " eli bitirdi";
      alt = kazanan >= 0 ? (sekil === "cift" ? "7 çiftle bitirdi." : "Seri ve gruplarla bitirdi.") + (okeyAtti ? " Okey atarak bitirdi: çifte puan!" : "") : "";
    } else {
      [0, 1, 2, 3].forEach(function (p) {
        if (p === kazanan) son[p] = -101;
        else if (!g.acti[p]) son[p] = 202;
        else son[p] = eller[p].reduce(function (s, t) { return s + tasDeger(t); }, 0) * (g.ciftActi[p] ? 2 : 1);
        g.toplam[p] += son[p];
      });
      g.gecmis.push(son.slice());
      baslik = kazanan < 0 ? "Taşlar bitti · El sona erdi" : kazanan === 0 ? "Tebrikler, 101 elini bitirdin!" : ISIM(kazanan) + " eli bitirdi";
      alt = "Bitiren −101, açamayan +202, açanlar elindeki taşların toplamı kadar ceza alır.";
    }
    g.sonEl = son;
    if (kazanan === 0) { ses("kazan"); try { if (window.Puan) window.Puan.ekle(g.tur); } catch (_) {} } else { try { if (window.Puan && window.Puan.katilim) window.Puan.katilim(); } catch (_) {} }
    tasCiz();
    var kazElHtml = "";
    if (kazanan > 0 && g.tur === "okey") {
      var r = C.coz(eller[kazanan], g.okey, "cover"), cf = C.ciftler(eller[kazanan], g.okey);
      var gruplar = sekil === "cift" ? cf.pairs : r.sets.map(function (s) { return sirali(s); });
      kazElHtml = '<div class="agm-kazel">' + gruplar.map(function (gr) { return '<span class="agm-grup">' + gr.map(function (t) { return tasHtml(t); }).join("") + "</span>"; }).join("") + "</div>";
    }
    var tab = '<table class="agm-tablo"><tr><th>Oyuncu</th><th>Bu el</th><th>Toplam</th></tr>' + [0, 1, 2, 3].map(function (p) { return "<tr" + (p === 0 ? ' class="ben"' : "") + "><td>" + esc(p ? ISIM(p) : benimAdim()) + "</td><td>" + (g.tur === "yuzbir" ? (son[p] > 0 ? "+" : "") + son[p] : (son[p] ? "+" + son[p] : "—")) + "</td><td><b>" + g.toplam[p] + "</b></td></tr>"; }).join("") + "</table>";
    setTimeout(function () {
      if (!g || !g.bitti) return;
      pencere('<div class="agm-kupa">' + (kazanan === 0 ? "🏆" : kazanan < 0 ? "🤝" : "🎲") + "</div><h3>" + esc(baslik) + "</h3><p class=\"agm-not\">" + alt + "</p>" + kazElHtml + tab + '<div class="agm-dugmeler"><button class="agm-btn altin" data-g="yeniel">Sonraki el</button><button class="agm-btn" data-g="yenioyun">Yeni oyun</button><button class="agm-btn" data-g="geri">Masalara dön</button></div>');
    }, 650);
    durum(baslik);
  }

  /* --- sürükle bırak (taşlar) --- */
  var surukle = null, sonDokun = { id: null, t: 0 };
  function basla(e) {
    if (!g || g.tur === "batak" || g.tur === "poker" || g.bitti) return;
    var rt = e.target.closest(".agm-rt"), dst = e.target.closest(".agm-deste.aktif"), yig = e.target.closest(".agm-yigin.aktif");
    if (!rt && !dst && !yig) return;
    var p0 = nokta(e);
    surukle = { id: rt ? rt.dataset.id : null, kaynak: rt ? "raf" : dst ? "deste" : "yigin", x: p0.x, y: p0.y, hareket: false, el: rt, hayal: null, pid: e.pointerId };
    try { kok.setPointerCapture(e.pointerId); } catch (_) {}
    kok.addEventListener("pointermove", hareket); kok.addEventListener("pointerup", birak); kok.addEventListener("pointercancel", iptal);
  }
  function hareket(e) {
    if (!surukle || e.pointerId !== surukle.pid) return;
    var p = nokta(e);
    if (!surukle.hareket && Math.hypot(p.x - surukle.x, p.y - surukle.y) > 12) {
      surukle.hareket = true;
      var lay = L[g.tur];
      var html = surukle.kaynak === "raf" ? surukle.el.innerHTML : surukle.kaynak === "yigin" ? (yigUst(3) ? tasHtml(yigUst(3)) : "") : '<span class="agm-arka"></span>';
      var h = document.createElement("div"); h.className = "agm-ucan surukle"; h.innerHTML = html;
      h.style.width = lay.tw + "px"; h.style.height = lay.th + "px"; h.style.setProperty("--tw", lay.tw + "px"); h.style.setProperty("--th", lay.th + "px");
      surukle.w = lay.tw; surukle.h = lay.th;
      ucus.appendChild(h); surukle.hayal = h;
      if (surukle.el) surukle.el.style.opacity = ".25";
    }
    if (surukle.hareket) {
      surukle.hayal.style.transform = "translate(" + (p.x - surukle.w / 2) + "px," + (p.y - surukle.h * 0.7) + "px) scale(1.08)";
      var alt = hedefBul(e);
      masaEl.querySelectorAll(".hedefte").forEach(function (x) { if (x !== alt) x.classList.remove("hedefte"); });
      if (alt) alt.classList.add("hedefte");
      e.preventDefault();
    }
  }
  function hedefBul(e) {
    if (surukle && surukle.hayal) surukle.hayal.style.display = "none";
    var el = document.elementFromPoint(e.clientX, e.clientY);
    if (surukle && surukle.hayal) surukle.hayal.style.display = "";
    if (!el) return null;
    return el.closest(".agm-yuva,[data-yigin='0'],[data-hedef='bitir'],[data-hedef='per']");
  }
  function temizle() {
    if (!surukle) return;
    if (surukle.hayal) surukle.hayal.remove(); if (surukle.el) surukle.el.style.opacity = "";
    masaEl.querySelectorAll(".hedefte").forEach(function (x) { x.classList.remove("hedefte"); });
    kok.removeEventListener("pointermove", hareket); kok.removeEventListener("pointerup", birak); kok.removeEventListener("pointercancel", iptal);
  }
  function iptal() { temizle(); surukle = null; }
  function birak(e) {
    var s = surukle; if (!s || e.pointerId !== s.pid) return;
    var hedef = s.hareket ? hedefBul(e) : null;
    temizle(); surukle = null;
    if (!s.hareket) {
      if (s.kaynak === "raf") { var simdi = Date.now(); if (sonDokun.id === s.id && simdi - sonDokun.t < 420) { sonDokun = { id: null, t: 0 }; if (g.sira === 0 && g.cekti) at(s.id); else durum(g.sira !== 0 ? "Sıra sende değil." : "Önce ortadan ya da soldan taş çekmelisin."); return; } sonDokun = { id: s.id, t: simdi }; }
      if (s.kaynak === "raf") { g.secili = g.secili === s.id ? null : s.id; masaEl.querySelectorAll(".agm-rt .agm-tas").forEach(function (x) { x.classList.remove("secili"); }); if (g.secili && s.el) s.el.querySelector(".agm-tas").classList.add("secili"); ses("tas"); }
      if (s.kaynak !== "raf" && g.sira === 0 && !g.cekti) cek(s.kaynak === "deste" ? "deste" : "yigin");
      return;
    }
    if (!hedef) return;
    if (s.kaynak === "raf") {
      if (hedef.classList.contains("agm-yuva")) {
        var to = +hedef.dataset.yuva, from = g.raf.findIndex(function (t) { return t && t.id === s.id; });
        if (from < 0 || to === from) return;
        var t = g.raf[from];
        if (!g.raf[to]) { g.raf[from] = null; g.raf[to] = t; }
        else {
          g.raf[from] = null;
          var satir = Math.floor(to / g.kol), bas = satir * g.kol, son = bas + g.kol - 1, bos = -1;
          for (var i = to + 1; i <= son; i++) if (!g.raf[i]) { bos = i; break; }
          if (bos >= 0) { for (var k = bos; k > to; k--) g.raf[k] = g.raf[k - 1]; g.raf[to] = t; }
          else { for (var k2 = to - 1; k2 >= bas; k2--) if (!g.raf[k2]) { bos = k2; break; }
            if (bos >= 0) { for (var k3 = bos; k3 < to; k3++) g.raf[k3] = g.raf[k3 + 1]; g.raf[to] = t; } else g.raf[from] = t; }
        }
        ses("tas"); tasCiz(); return;
      }
      if (hedef.dataset.yigin === "0") { at(s.id); return; }
      if (hedef.dataset.hedef === "bitir") { bitirDene(s.id); return; }
      if (hedef.dataset.hedef === "per") { isle(s.id, +hedef.dataset.per); return; }
      return;
    }
    if (g.sira === 0 && !g.cekti && hedef.classList.contains("agm-yuva")) cek(s.kaynak === "deste" ? "deste" : "yigin", +hedef.dataset.yuva);
  }
  document.addEventListener("click", function (e) {
    if (!acik() || !g || g.tur === "batak" || g.tur === "poker") return;
    var y = e.target.closest && e.target.closest('#agm [data-yigin="0"]');
    if (y && g.secili) { e.preventDefault(); at(g.secili); }
  }, true);

  /* =====================================================================
     KARTLAR (Batak + Poker)
     ===================================================================== */
  var RENKLER = ["♠", "♥", "♦", "♣"], RUTBE = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
  function kartDeste() { var d = []; RENKLER.forEach(function (s) { RUTBE.forEach(function (r, i) { d.push({ s: s, r: r, v: i + 2, id: s + r }); }); }); return karistir(d); }
  function kirmizi(s) { return s === "♥" || s === "♦"; }
  function kartHtml(c, ek) {
    if (!c) return "";
    var yuz = c.v > 10 && c.v < 14;
    return '<span class="agm-kart' + (kirmizi(c.s) ? " kirmizi" : "") + (ek ? " " + ek : "") + '" aria-label="' + c.r + " " + c.s + '"><i class="kk ust"><b>' + c.r + "</b>" + c.s + '</i><span class="ko' + (yuz ? " yuz" : "") + '">' + (yuz ? "<b>" + c.r + "</b>" + c.s : c.s) + '</span><i class="kk alt"><b>' + c.r + "</b>" + c.s + "</i></span>";
  }
  function arkaHtml() { return '<span class="agm-karka"></span>'; }
  function kartSirala(a, b) { var o = { "♠": 0, "♥": 1, "♣": 2, "♦": 3 }; return (o[a.s] - o[b.s]) || (b.v - a.v); }

  /* ---------- BATAK ---------- */
  function batakBasla(yeniOyun) {
    var eski = g && g.tur === "batak" && !yeniOyun ? g : null;
    var d = kartDeste(), dagitan = eski ? (eski.dagitan + 1) % 4 : 3;
    g = { tur: "batak", eller: [0, 1, 2, 3].map(function () { return d.splice(0, 13); }), dagitan: dagitan, asama: "ihale", ihale: [null, null, null, null], pas: [false, false, false, false],
      enYuksek: 0, alan: -1, koz: null, kozKirildi: false, yer: [], sira: (dagitan + 1) % 4, aldi: [0, 0, 0, 0], secili: null,
      toplam: eski ? eski.toplam : [0, 0, 0, 0], elNo: eski ? eski.elNo + 1 : 1, sonEl: null };
    g.eller[0].sort(kartSirala);
    batakCiz(); ses("kart");
    durum("Kartlar dağıtıldı. İhale " + (g.sira === 0 ? "senden" : ISIM(g.sira) + "'dan") + " başlıyor.");
    batakDongu(nesil);
  }
  function guc(el) {
    var p = 0, say = {};
    el.forEach(function (c) { say[c.s] = (say[c.s] || 0) + 1; if (c.v === 14) p += 1; else if (c.v === 13) p += 0.75; else if (c.v === 12) p += 0.4; else if (c.v === 11) p += 0.15; });
    var uz = Object.keys(say).map(function (s) { return say[s]; }).sort(function (a, b) { return b - a; });
    return p + Math.max(0, (uz[0] || 0) - 3) * 0.9 + Math.max(0, (uz[1] || 0) - 4) * 0.4;
  }
  function enIyiKoz(el) { var say = {}, puan = {}; el.forEach(function (c) { say[c.s] = (say[c.s] || 0) + 1; puan[c.s] = (puan[c.s] || 0) + c.v; }); return RENKLER.slice().sort(function (a, b) { return ((say[b] || 0) * 20 + (puan[b] || 0)) - ((say[a] || 0) * 20 + (puan[a] || 0)); })[0]; }
  function kazananKart(yer, koz) { if (koz === undefined) koz = g.koz; var b = yer[0]; for (var i = 1; i < yer.length; i++) { var x = yer[i], xk = x.c.s === koz, bk = b.c.s === koz; if ((xk && !bk) || (x.c.s === b.c.s && x.c.v > b.c.v)) b = x; } return b; }
  function yasal(el, yer, G) {
    G = G || g;
    if (!yer.length) { if (!G.kozKirildi) { var kozsuz = el.filter(function (c) { return c.s !== G.koz; }); if (kozsuz.length) return kozsuz; } return el.slice(); }
    var Ld = yer[0].c.s, w = kazananKart(yer, G.koz).c, ayni = el.filter(function (c) { return c.s === Ld; });
    if (ayni.length) { if (w.s === Ld) { var yuksek = ayni.filter(function (c) { return c.v > w.v; }); if (yuksek.length) return yuksek; } return ayni; }
    var kozlar = el.filter(function (c) { return c.s === G.koz; });
    if (kozlar.length) { if (w.s === G.koz) { var yk = kozlar.filter(function (c) { return c.v > w.v; }); if (yk.length) return yk; } return kozlar; }
    return el.slice();
  }
  function batakCiz() {
    if (!g) return;
    var lay = L.batak, h = "";
    lay.koltuk.forEach(function (r, p) { h += vurguHtml(p, r, 1); });
    /* plakalar */
    lay.plaka.forEach(function (r, p) {
      var bilgi = g.asama === "ihale" ? (g.pas[p] ? "Pas" : g.ihale[p] ? "İhale " + g.ihale[p] : g.toplam[p] + " Puan") : (g.alan === p ? "İhale " + g.enYuksek + " · " : "") + g.aldi[p] + " el";
      h += yazi(r, "<b>" + esc(p ? ISIM(p) : benimAdim()) + "</b><small>" + bilgi + "</small>", "plaka");
    });
    /* üst çubuk */
    var sv = seviye();
    h += yazi([203, 24, 135, 40], sayiYaz(altin()), "sayi") + yazi([478, 24, 100, 40], sayiYaz(puanim()), "sayi");
    h += yazi([212, 88, 132, 40], "Seviye " + sv, "sayi sol") + '<div class="agm-cubuk" ' + bx([352, 98, 148, 20]) + '><i style="width:' + (puanim() % 1000) / 10 + '%"></i></div>';
    h += hs([20, 8, 105, 105], "geri") + hs([1305, 8, 107, 95], "yakinda", "Mağaza") + hs([1428, 8, 100, 95], "yakinda", "Sıralama") + hs([1545, 8, 97, 95], "yakinda", "Arkadaşlar") + hs([1658, 8, 95, 95], "menu", "Ayarlar") + hs([1768, 8, 92, 95], "kapat", "Çıkış");
    h += hs([25, 700, 93, 90], g.online ? "sohbet" : "yakinda", "Sohbet") + hs([138, 700, 93, 90], g.online ? "onsesli" : "yakinda", "Sesli sohbet");
    /* bilgi */
    if (g.koz || g.enYuksek) h += '<div class="agm-bilgi" style="left:420px;top:470px">' + (g.koz ? '<span class="agm-koz' + (kirmizi(g.koz) ? " kirmizi" : "") + '">KOZ ' + g.koz + "</span>" : "") + (g.enYuksek ? "<span>İhale: <b>" + esc(g.alan === 0 ? "Sen" : g.alan >= 0 ? ISIM(g.alan) : "—") + " · " + g.enYuksek + "</b></span>" : "") + "</div>";
    /* yerdeki kartlar */
    lay.yer.forEach(function (pos, p) {
      var x = g.yer.find(function (y) { return y.p === p; });
      h += '<span class="agm-yerk" data-yer="' + p + '" ' + bx([pos[0], pos[1], lay.tcw, lay.tch], "--cw:" + lay.tcw + "px;--ch:" + lay.tch + "px;transform:rotate(" + [2, 7, -3, -7][p] + "deg)") + ">" + (x ? kartHtml(x.c) : "") + "</span>";
    });
    /* el */
    var oyna = g.asama === "oyun" && g.sira === 0, yl = oyna ? yasal(g.eller[0], g.yerYasal || g.yer) : [];
    var el = g.eller[0], n = el.length, gen = lay.adim * (n - 1) + lay.cw, x0 = lay.elX - gen / 2;
    el.forEach(function (c, i) {
      var uygun = yl.indexOf(c) >= 0, aci = (i - (n - 1) / 2) * 1.6, dy = Math.pow(i - (n - 1) / 2, 2) * 1.1, sec = g.secili === c.id;
      h += '<button class="agm-elk' + (oyna ? (uygun ? " uygun" : " soluk") : "") + (sec ? " secili" : "") + '" data-g="kart" data-id="' + c.id + '" ' + bx([Math.round(x0 + i * lay.adim), lay.elY, lay.cw, lay.ch], "--cw:" + lay.cw + "px;--ch:" + lay.ch + "px;--a:" + aci.toFixed(1) + "deg;--dy:" + dy.toFixed(1) + "px;z-index:" + (10 + i)) + ">" + kartHtml(c) + "</button>";
    });
    h += '<button class="agm-hs agm-oyna' + (oyna && g.secili ? " hazir" : "") + '" data-g="oyna" ' + bx([1560, 680, 285, 115]) + ' aria-label="Oyna"></button>';
    if (!(g.online && ON && ON.izle)) h += otoBtnHtml();
    h += '<div class="agm-panel" id="agmPanel" style="left:935px;top:300px"></div>';
    masaEl.innerHTML = h;
    sureCiz();
  }
  /* Otomatik oynama (sahip 2026-12-18): aç-kapa düğmesi, cihazda hatırlanır. Açıkken ihale, koz ve kartlar bot
     mantığıyla senin yerine oynanır. Ayrıca düğmeden bağımsız: atılabilecek tek kart (mecburi kart) varsa beklemeden atılır. */
  var OTO_KEY = "arenaBatakOto", otoT = null, OTO_GECIKME = 700, MECBURI_GECIKME = 650;
  function otoAcik() { try { return localStorage.getItem(OTO_KEY) === "1"; } catch (_) { return false; } }
  function otoBtnHtml() { var on = otoAcik(); return '<button class="agm-otobtn' + (on ? " on" : "") + '" data-g="oto" aria-pressed="' + on + '" ' + bx([16, 602, 250, 62]) + ">🤖 Otomatik: <b>" + (on ? "AÇIK" : "KAPALI") + "</b></button>"; }
  function otoDegistir() {
    var on = !otoAcik(); try { localStorage.setItem(OTO_KEY, on ? "1" : "0"); } catch (_) {}
    var b = q('[data-g="oto"]'); if (b) b.outerHTML = otoBtnHtml();
    durum(on ? "Otomatik oynama açık: ihale, koz ve kartlar senin yerine oynanır." : "Otomatik oynama kapalı: sıra sende olunca sen oynarsın.");
    ses("kart"); otoKontrol();
  }
  function otoKontrol() {
    clearTimeout(otoT); otoT = null;
    if (!g || g.tur !== "batak") return;
    if (g.online) { onOtoKontrol(); return; }
    if (!batakBekleyen || g.asama === "bitti") return;
    var benim = g.asama === "koz" ? g.alan === 0 : g.sira === 0; if (!benim) return;
    var oto = otoAcik(), y = g.asama === "oyun" ? yasal(g.eller[0], g.yer) : [];
    if (!oto && y.length !== 1) return;
    var n = nesil, f = batakBekleyen;
    otoT = setTimeout(function () {
      otoT = null;
      if (!g || n !== nesil || batakBekleyen !== f) return;
      var d, acik = otoAcik();
      if (g.asama === "ihale") { if (!acik) return; var alt = Math.max(5, g.enYuksek + 1), tahmin = Math.floor(3.2 + guc(g.eller[0]) * 1.25); d = tahmin >= alt ? alt : 0; }
      else if (g.asama === "koz") { if (!acik) return; d = enIyiKoz(g.eller[0]); }
      else if (g.asama === "oyun") { var y2 = yasal(g.eller[0], g.yer); if (acik) d = botKart(0); else if (y2.length === 1) d = y2[0]; else return; }
      else return;
      batakBekleyen = null; g.secili = null; f(d);
    }, oto ? OTO_GECIKME : MECBURI_GECIKME);
  }
  function onOtoKontrol() {
    if (!ON || ON.oy !== "batak" || ON.izle || !ON.S) return;
    var S = ON.S, k = ON.seat; if (S.bitti || S.sira !== k || S.kolt[k] !== onUid) return;
    var oto = otoAcik(), y = S.asama === "oyun" ? yasal(g.eller[0], g.yerYasal || [], g) : [];
    if (!oto && y.length !== 1) return;
    var t0 = S.t, tek = y.length === 1 ? y[0].id : null;
    otoT = setTimeout(function () {
      otoT = null;
      if (!ON || !ON.S || ON.S.t !== t0 || ON.S.sira !== k || ON.S.bitti) return;
      if (otoAcik()) onHamle({ tip: "oto", k: k, akil: true, t: t0 });
      else if (tek) onHamle({ tip: "kart", k: k, id: tek, t: t0 });
    }, oto ? OTO_GECIKME : MECBURI_GECIKME);
  }
  var batakBekleyen = null;
  function batakTik(a, b) {
    if (g.online) { onBatakTik(a, b); return; }
    if (a === "ihale" && g.asama === "ihale" && g.sira === 0 && batakBekleyen) { var f = batakBekleyen; batakBekleyen = null; f(+b.dataset.n); return; }
    if (a === "koz" && g.asama === "koz" && batakBekleyen) { var f2 = batakBekleyen; batakBekleyen = null; f2(b.dataset.s); return; }
    if ((a === "kart" || a === "oyna") && g.asama === "oyun" && g.sira === 0 && batakBekleyen) {
      var id = a === "kart" ? b.dataset.id : g.secili; if (!id) { durum("Kartı masaya sürükle, karta çift dokun ya da seçip Oyna'ya bas."); return; }
      var c = g.eller[0].find(function (x) { return x.id === id; }); if (!c) return;
      if (yasal(g.eller[0], g.yer).indexOf(c) < 0) { durum(kuralMesaj(c)); g.secili = null; batakCiz(); return; }
      if (a === "kart" && g.secili !== id) { g.secili = id; batakCiz(); ses("kart"); return; }
      var f3 = batakBekleyen; batakBekleyen = null; g.secili = null; f3(c);
    }
  }
  /* Batak: karta çift dokun ya da kartı masaya sürükle → at */
  var bkS = null, bkYut = 0, bkSon = { id: null, t: 0 };
  function bkOyna(id) {
    if (!g || g.tur !== "batak" || g.asama !== "oyun" || g.sira !== 0 || (!batakBekleyen && !g.online)) return;
    g.secili = id; batakTik("kart", { dataset: { id: id }, cift: 1 });
  }
  function bkBasla(e) {
    if (!g || g.tur !== "batak" || g.asama !== "oyun" || g.bitti) return;
    var el = e.target.closest && e.target.closest(".agm-elk"); if (!el || !kok.contains(el)) return;
    var p0 = nokta(e); bkS = { id: el.dataset.id, el: el, x: p0.x, y: p0.y, hareket: false, hayal: null, pid: e.pointerId };
    kok.addEventListener("pointermove", bkHareket, { passive: false }); kok.addEventListener("pointerup", bkBirak); kok.addEventListener("pointercancel", bkTemizle);
  }
  function bkHareket(e) {
    var s = bkS; if (!s || e.pointerId !== s.pid) return;
    var p = nokta(e), lay = L.batak;
    if (!s.hareket && Math.hypot(p.x - s.x, p.y - s.y) > 14) {
      s.hareket = true; try { kok.setPointerCapture(e.pointerId); } catch (_) {}
      var h = document.createElement("div"); h.className = "agm-ucan surukle"; h.innerHTML = s.el.innerHTML;
      h.style.width = lay.cw + "px"; h.style.height = lay.ch + "px"; h.style.setProperty("--cw", lay.cw + "px"); h.style.setProperty("--ch", lay.ch + "px");
      ucus.appendChild(h); s.hayal = h; s.el.style.opacity = ".25";
    }
    if (s.hareket) { s.hayal.style.transform = "translate(" + (p.x - lay.cw / 2) + "px," + (p.y - lay.ch * 0.6) + "px) scale(1.05)"; e.preventDefault(); }
  }
  function bkTemizle() {
    var s = bkS; bkS = null; if (!s) return;
    if (s.hayal) s.hayal.remove(); if (s.el) s.el.style.opacity = "";
    kok.removeEventListener("pointermove", bkHareket); kok.removeEventListener("pointerup", bkBirak); kok.removeEventListener("pointercancel", bkTemizle);
    return s;
  }
  function bkBirak(e) {
    if (!bkS || e.pointerId !== bkS.pid) return;
    var p = nokta(e), s = bkTemizle();
    if (s.hareket) { bkYut = Date.now() + 400; if (p.y < L.batak.elY - 40) bkOyna(s.id); return; }
    var t = Date.now();
    if (bkSon.id === s.id && t - bkSon.t < 450) { bkSon = { id: null, t: 0 }; bkYut = t + 400; bkOyna(s.id); return; }
    bkSon = { id: s.id, t: t };
  }
  function kuralMesaj(c) {
    if (!g.yer.length) return "Koz henüz kırılmadı: kozla başlayamazsın.";
    var Ld = g.yer[0].c.s;
    if (g.eller[0].some(function (x) { return x.s === Ld; })) return c.s === Ld ? "Yerdeki kartı geçebiliyorsan büyüğünü atmalısın." : "Yerdeki renge (" + Ld + ") uymalısın.";
    return "Elinde o renk yok: koz (" + g.koz + ") atmalısın" + (kazananKart(g.yer).c.s === g.koz ? " ve yerdeki kozu geçmelisin." : ".");
  }
  async function batakDongu(n) {
    while (g && n === nesil) {
      var aktif = [0, 1, 2, 3].filter(function (p) { return !g.pas[p]; });
      if (!aktif.length) break;
      if (g.enYuksek && aktif.length === 1) break;
      var p = g.sira;
      if (g.pas[p] || (g.alan === p && g.enYuksek)) { g.sira = (p + 1) % 4; continue; }
      var teklif;
      if (p === 0) {
        batakCiz(); ihalePanel(); sureBaslat(0, SURE, function () { if (batakBekleyen) { var f = batakBekleyen; batakBekleyen = null; f(0); } });
        durum("İhale sırası sende" + (g.enYuksek ? ": " + g.enYuksek + " üstü teklif ver ya da pas geç." : ": en az 5 teklif ver ya da pas geç."));
        teklif = await new Promise(function (r) { batakBekleyen = r; otoKontrol(); });
        sureDurdur();
      } else {
        batakCiz(); sureBaslat(p, 1.2); await bekle(700 + Math.random() * 400);
        var tahmin = Math.floor(3.2 + guc(g.eller[p]) * 1.25), alt = Math.max(5, g.enYuksek + 1);
        teklif = tahmin >= alt ? alt : 0;
      }
      if (!g || n !== nesil) return;
      if (teklif) { g.ihale[p] = teklif; g.enYuksek = teklif; g.alan = p; } else g.pas[p] = true;
      batakCiz(); balon(p, teklif ? String(teklif) : "Pas"); ses("kart");
      await bekle(450);
      g.sira = (p + 1) % 4;
    }
    if (!g || n !== nesil) return;
    if (!g.enYuksek) { durum("Herkes pas geçti. Kartlar yeniden dağıtılıyor…"); await bekle(1300); if (g && n === nesil) { var tp = g.toplam, en = g.elNo; nesil++; batakBasla(false); g.toplam = tp; g.elNo = en; } return; }
    g.asama = "koz"; batakCiz();
    if (g.alan === 0) {
      kozPanel(); durum("İhaleyi " + g.enYuksek + " ile aldın. Koz rengini seç.");
      sureBaslat(0, SURE, function () { if (batakBekleyen) { var f = batakBekleyen; batakBekleyen = null; f(enIyiKoz(g.eller[0])); } });
      g.koz = await new Promise(function (r) { batakBekleyen = r; otoKontrol(); }); sureDurdur();
    } else { await bekle(700); g.koz = enIyiKoz(g.eller[g.alan]); balon(g.alan, "Koz " + g.koz); }
    if (!g || n !== nesil) return;
    durum((g.alan === 0 ? "Sen" : ISIM(g.alan)) + " ihaleyi " + g.enYuksek + " ile aldı. Koz " + g.koz + ". İlk eli ihaleyi alan açar.");
    g.asama = "oyun"; g.sira = g.alan; batakCiz(); await bekle(900);
    for (var tur = 0; tur < 13; tur++) {
      g.yer = [];
      for (var k = 0; k < 4; k++) {
        if (!g || n !== nesil) return;
        var o = g.sira, kart;
        batakCiz();
        if (o === 0) {
          sureBaslat(0, SURE, function () { if (batakBekleyen) { var f = batakBekleyen; batakBekleyen = null; var y = yasal(g.eller[0], g.yer); f(y[y.length - 1]); } });
          durum(!g.yer.length ? "Sıra sende: ilk kartı seç ve oyna" + (g.kozKirildi ? "." : " (koz kırılmadan kozla başlanmaz).") : "Sıra sende: parlayan kartlardan birini seç ve oyna.");
          kart = await new Promise(function (r) { batakBekleyen = r; otoKontrol(); }); sureDurdur();
        } else { sureBaslat(o, 1); await bekle(520 + Math.random() * 380); kart = botKart(o); }
        if (!g || n !== nesil) return;
        await kartOyna(o, kart);
        g.sira = (o + 1) % 4;
      }
      var w = kazananKart(g.yer).p;
      g.aldi[w]++; batakCiz();
      var yk = q('[data-yer="' + w + '"] .agm-kart'); if (yk) yk.classList.add("parla");
      durum((w === 0 ? "Eli sen aldın" : ISIM(w) + " eli aldı") + " · " + g.aldi[w] + " el");
      await bekle(900); if (!g || n !== nesil) return;
      var hr = koltukRect(w) || { x: AW / 2, y: AH / 2, w: 1, h: 1 };
      var ucanlar = g.yer.map(function (x) { var e = q('[data-yer="' + x.p + '"] .agm-kart'); var r = e ? yr(e) : null; if (e) e.style.visibility = "hidden"; return r ? uc(kartHtml(x.c), r, { x: hr.x + hr.w / 2 - r.w * 0.3, y: hr.y + hr.h / 2 - r.h * 0.3, w: r.w * 0.6, h: r.h * 0.6 }, 380, "kucul") : null; });
      ses("kart");
      await Promise.all(ucanlar); if (!g || n !== nesil) return;
      g.yer = []; g.sira = w; batakCiz();
      await bekle(200);
    }
    batakSonu();
  }
  async function kartOyna(p, c) {
    var kaynak;
    if (p === 0) { var e = q('.agm-elk[data-id="' + c.id + '"]'); kaynak = e ? yr(e) : null; } else kaynak = koltukRect(p);
    g.eller[p].splice(g.eller[p].indexOf(c), 1);
    if (c.s === g.koz) g.kozKirildi = true;
    g.yer.push({ p: p, c: c });
    batakCiz();
    var hedef = q('[data-yer="' + p + '"] .agm-kart');
    if (hedef) { hedef.style.visibility = "hidden"; await uc(kartHtml(c), kaynak, yr(hedef), 340); if (hedef.isConnected) hedef.style.visibility = ""; }
    ses("kart");
  }
  function botKart(p, G) {
    if (!G && p !== 0 && g && window.ArenaZorluk && window.ArenaZorluk.sapma(g.tur)) { var yz = yasal(g.eller[p], g.yer, g); if (yz.length) return yz[Math.floor(Math.random() * yz.length)]; }
    G = G || g;
    var el = G.eller[p], y = yasal(el, G.yer, G), artan = y.slice().sort(function (a, b) { return a.v - b.v; });
    if (!G.yer.length) {
      var as = artan.filter(function (c) { return c.v === 14 && c.s !== G.koz; }); if (as.length) return as[0];
      if (G.kozKirildi) { var kozA = artan.filter(function (c) { return c.s === G.koz && c.v >= 13; }); if (kozA.length && p === G.alan) return kozA[kozA.length - 1]; }
      var say = {}; el.forEach(function (c) { say[c.s] = (say[c.s] || 0) + 1; });
      return artan.slice().sort(function (a, b) { return (say[a.s] - say[b.s]) || (a.v - b.v); })[0];
    }
    var w = kazananKart(G.yer, G.koz), gecen = artan.filter(function (c) { return (c.s === G.koz && w.c.s !== G.koz) || (c.s === w.c.s && c.v > w.c.v); });
    if (gecen.length) return G.yer.length === 3 ? gecen[0] : gecen[gecen.length - 1].v === 14 ? gecen[gecen.length - 1] : gecen[0];
    return artan[0];
  }
  function ihalePanel() {
    var p = q("#agmPanel"); if (!p) return;
    var min = Math.max(5, g.enYuksek + 1), d = "";
    for (var i = min; i <= 13; i++) d += '<button class="agm-btn ihale" data-g="ihale" data-n="' + i + '">' + i + "</button>";
    p.innerHTML = '<div class="agm-ihale"><b>KAÇ ALIRSIN?</b><div>' + d + '<button class="agm-btn pas" data-g="ihale" data-n="0">PAS</button></div></div>';
  }
  function kozPanel() {
    var p = q("#agmPanel"); if (!p) return;
    p.innerHTML = '<div class="agm-ihale"><b>KOZ SEÇ</b><div>' + RENKLER.map(function (s) { return '<button class="agm-btn kozb' + (kirmizi(s) ? " kirmizi" : "") + '" data-g="koz" data-s="' + s + '">' + s + "</button>"; }).join("") + "</div></div>";
  }
  function batakSonu() {
    var son = [0, 1, 2, 3].map(function (p) { if (p === g.alan) return g.aldi[p] >= g.enYuksek ? g.aldi[p] : -g.enYuksek; return g.aldi[p]; });
    son.forEach(function (v, p) { g.toplam[p] += v; }); g.sonEl = son; g.asama = "bitti";
    var tuttu = g.aldi[g.alan] >= g.enYuksek, benKazandi = (g.alan === 0 && tuttu) || (g.alan !== 0 && !tuttu && g.aldi[0] >= 3);
    if (benKazandi) { ses("kazan"); try { if (window.Puan) window.Puan.ekle("batak"); } catch (_) {} } else { try { if (window.Puan && window.Puan.katilim) window.Puan.katilim(); } catch (_) {} }
    var baslik = g.alan === 0 ? (tuttu ? "Tebrikler! İhaleni tutturdun (" + g.aldi[0] + "/" + g.enYuksek + ")" : "İhaleni tutturamadın (" + g.aldi[0] + "/" + g.enYuksek + ")") : ISIM(g.alan) + " ihalesini " + (tuttu ? "tutturdu" : "tutturamadı") + " (" + g.aldi[g.alan] + "/" + g.enYuksek + ")";
    var tab = '<table class="agm-tablo"><tr><th>Oyuncu</th><th>Aldığı</th><th>Bu el</th><th>Toplam</th></tr>' + [0, 1, 2, 3].map(function (p) { return "<tr" + (p === 0 ? ' class="ben"' : "") + "><td>" + esc(p ? ISIM(p) : benimAdim()) + (p === g.alan ? " ★" : "") + "</td><td>" + g.aldi[p] + "</td><td>" + (son[p] > 0 ? "+" : "") + son[p] + "</td><td><b>" + g.toplam[p] + "</b></td></tr>"; }).join("") + "</table>";
    batakCiz(); durum(baslik);
    pencere('<div class="agm-kupa">' + (benKazandi ? "🏆" : "🃏") + "</div><h3>" + esc(baslik) + "</h3>" + tab + '<p class="agm-not">★ ihaleyi alan. Tutturan aldığı el kadar artı, tutturamayan ihalesi kadar eksi alır.</p><div class="agm-dugmeler"><button class="agm-btn altin" data-g="yeniel">Sonraki el</button><button class="agm-btn" data-g="yenioyun">Yeni oyun</button><button class="agm-btn" data-g="geri">Masalara dön</button></div>');
  }

  /* ---------- POKER (Texas Hold'em, 5 kişi) ---------- */
  var KUCUK = 5000, BUYUK = 10000, FIS_KEY = "arenaPokerFis", BEDAVA_KEY = "arenaPokerBedava";
  var BOT_FIS = [134855000, 500000, 1000000, 34916712];
  function fisOku() { try { var v = Number(localStorage.getItem(FIS_KEY)); return isFinite(v) && v > 0 ? v : 1000000; } catch (_) { return 1000000; } }
  function fisYaz(v) { try { localStorage.setItem(FIS_KEY, String(Math.max(0, Math.floor(v)))); } catch (_) {} }
  function pokerBasla(yeniOyun) {
    var eski = g && g.tur === "poker" ? g : null;
    var fis = [fisOku()].concat(BOT_FIS.map(function (v, i) { var e = eski && eski.p[i + 1].fis; return e && e >= BUYUK * 2 ? e : v; }));
    var dagitan = eski ? (eski.dagitan + 1) % 5 : 0;
    g = { tur: "poker", p: fis.map(function (f) { return { fis: f, el: [], bahis: 0, katki: 0, cekildi: false, allin: false, oynadi: false }; }),
      deste: kartDeste(), masa: [], dagitan: dagitan, tur2: 0, enYuksekBahis: 0, artis: BUYUK, sira: 0, bitti: false, elNo: eski ? eski.elNo + 1 : 1, sonEl: null, goster: false, kazananlar: [] };
    if (g.p[0].fis < BUYUK) { pokerCiz(); durum("Fişin kalmadı. Sağ üstteki ÜCRETSİZ'e dokun.", true); g.bitti = true; return; }
    pokerDongu(nesil);
  }
  function pokerSiradaki(i, P) { P = P || g.p; for (var k = 1; k <= 5; k++) { var j = (i + k) % 5; if (!P[j].cekildi && P[j].fis + P[j].bahis > 0) return j; } return i; }
  function ode(p, miktar, P) { var o = (P || g.p)[p], m = Math.min(Math.max(0, Math.floor(miktar)), o.fis); o.fis -= m; o.bahis += m; o.katki += m; if (o.fis === 0) o.allin = true; return m; }
  function pokerCiz() {
    if (!g) return;
    var lay = L.poker, h = "";
    /* koltuk vurguları: 0 = pil, diğerleri avatar */
    h += vurguHtml(0, lay.pil[0], 0);
    lay.av.forEach(function (r, i) { h += vurguHtml(i + 1, r, 1); });
    g.p.forEach(function (o, i) {
      var pr = lay.pil[i];
      h += yazi(pr, (i === 0 ? '<i class="agm-coin"></i>' : "") + sayiYaz(o.fis) + "$", "pil" + (o.cekildi ? " soluk" : ""));
      if (i > 0) h += yazi([pr[0] - 20, pr[1] - 30, pr[2] + 40, 28], esc(ISIM(i)) + (o.cekildi ? " · Çekildi" : o.allin ? " · ALL-IN" : ""), "ad");
      if (i > 0 && o.el.length && !o.cekildi) {
        var kr = lay.kart[i];
        h += '<div class="agm-pk-arka" ' + bx(kr) + ">" + (g.goster ? o.el.map(function (c) { return '<span style="--cw:62px;--ch:88px">' + kartHtml(c) + "</span>"; }).join("") : arkaHtml() + arkaHtml()) + "</div>";
      }
      if (o.bahis > 0) { var bp = lay.bahis[i]; h += '<div class="agm-bahis" data-bahis="' + i + '" style="left:' + bp[0] + "px;top:" + bp[1] + 'px"><i class="agm-fis"></i>' + sayiYaz(o.bahis) + "</div>"; }
      if (i === g.dagitan) { var dpos = i === 0 ? [1075, 640] : [lay.av[i - 1][0] + (i <= 2 ? -10 : lay.av[i - 1][2] - 30), lay.av[i - 1][1] + lay.av[i - 1][3] - 40]; h += '<div class="agm-d" style="left:' + dpos[0] + "px;top:" + dpos[1] + 'px">D</div>'; }
    });
    /* benim kartlarım */
    var ben = g.p[0];
    lay.benim.forEach(function (r, k) {
      var c = ben.el[k];
      h += '<div class="agm-benim' + (ben.cekildi ? " soluk" : "") + '" data-benim="' + k + '" ' + bx([r[0], r[1], r[2], r[3]], "--cw:" + r[2] + "px;--ch:" + r[3] + "px;transform:rotate(" + r[4] + "deg)") + ">" + (c ? kartHtml(c) : arkaHtml()) + "</div>";
    });
    /* masa kartları */
    for (var i = 0; i < 5; i++) h += '<div class="agm-board" data-board="' + i + '" ' + bx([708 + i * 93, 318, 86, 122], "--cw:86px;--ch:122px") + ">" + (g.masa[i] ? kartHtml(g.masa[i]) : "") + "</div>";
    var pot = g.p.reduce(function (s, o) { return s + o.katki; }, 0);
    if (pot) h += '<div class="agm-pot" ' + bx([805, 473, 260, 40]) + '><i class="agm-fis"></i>POT ' + sayiYaz(pot) + "$</div>";
    /* eylem düğmeleri */
    var benimSira = g.sira === 0 && !g.bitti && !ben.cekildi && !ben.allin && g.durum === "bahis";
    var gerek = Math.max(0, g.enYuksekBahis - ben.bahis), artir = Math.min(ben.fis, gerek + g.artis);
    var et = [["Çekil", 1225, 715, 160, 100, "pk-cekil"], [gerek ? "Gör " + kisa(gerek) : "Kontrol", 1398, 715, 164, 100, "pk-gor"], [artir >= ben.fis ? "ALL-IN" : "Artır " + kisa(artir), 1575, 705, 190, 110, "pk-artir"]];
    et.forEach(function (x) { h += '<button class="agm-hs agm-pkb' + (benimSira ? "" : " kapali") + '" data-g="' + x[5] + '" ' + bx([x[1], x[2], x[3], x[4]]) + ' aria-label="' + x[0] + '"></button><div class="agm-etiket' + (benimSira ? "" : " kapali") + '" style="left:' + (x[1] + x[3] / 2) + "px;top:" + (x[2] - 34) + 'px">' + x[0] + "</div>"; });
    /* hotspotlar */
    h += hs([20, 10, 110, 85], "geri") + hs([158, 10, 90, 85], "geri", "Masalar") + hs([272, 10, 90, 85], "yakinda", "Destek");
    h += hs([25, 175, 120, 105], "yakinda", "Market") + hs([25, 290, 120, 110], "geri", "Masalar") + hs([25, 405, 120, 110], "yakinda", "Turnuva");
    h += hs([1758, 172, 95, 95], "yakinda", "VIP") + hs([1750, 290, 110, 100], "yakinda", "Arkadaşlar") + hs([1758, 405, 95, 105], g.online ? "sohbet" : "yakinda", "Mesajlar");
    h += hs([25, 732, 85, 85], "menu", "Ayarlar") + hs([128, 732, 90, 85], "yakinda", "Arkadaşlar") + hs([235, 732, 102, 85], g.online ? "sohbet" : "yakinda", "Sohbet");
    h += hs([1695, 5, 165, 125], "pk-bedava", "Ücretsiz fiş") + hs([760, 245, 355, 45], "pk-bahsis", "Dağıtıcıya bahşiş ver");
    h += '<div class="agm-vurgu yuv" data-koltuk="9" ' + bx([840, 20, 190, 190]) + "></div>";
    masaEl.innerHTML = h;
    sureCiz();
  }
  function kisa(n) { return n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0).replace(".", ",") + " Mn" : n >= 1e3 ? Math.round(n / 1e3) + " B" : String(n); }
  var pokerBekleyen = null;
  function pokerTik(a) {
    if (g.online) { onPokerTik(a); return; }
    if (a === "pk-bedava") {
      var son = 0; try { son = Number(localStorage.getItem(BEDAVA_KEY)) || 0; } catch (_) {}
      if (Date.now() - son < 3600000) { durum("Ücretsiz fiş saatte bir alınır. " + Math.ceil((3600000 - (Date.now() - son)) / 60000) + " dk sonra tekrar dene."); return; }
      try { localStorage.setItem(BEDAVA_KEY, String(Date.now())); } catch (_) {}
      g.p[0].fis += 250000; fisYaz(g.p[0].fis); ses("kazan"); durum("250.000$ ücretsiz fiş hesabına eklendi!"); pokerCiz();
      if (g.bitti && !g.p[0].el.length) { nesil++; pokerBasla(false); }
      return;
    }
    if (a === "pk-bahsis") {
      if (g.p[0].fis < 1000) { durum("Bahşiş için yeterli fişin yok."); return; }
      g.p[0].fis -= 1000; fisYaz(g.p[0].fis); balon(9, "Teşekkürler! 💛"); ses("fis"); pokerCiz(); return;
    }
    if (!pokerBekleyen || g.sira !== 0) return;
    var f = pokerBekleyen; pokerBekleyen = null;
    f(a === "pk-cekil" ? "cekil" : a === "pk-gor" ? "gor" : "artir");
  }
  async function pokerDongu(n) {
    var P = g.p;
    /* kör bahisler */
    var kb = pokerSiradaki(g.dagitan), bb = pokerSiradaki(kb);
    ode(kb, KUCUK); ode(bb, BUYUK); g.enYuksekBahis = BUYUK; g.durum = "dagit";
    pokerCiz(); ses("fis");
    /* dağıt: kartlar dağıtıcıdan uçar */
    var dag = { x: 900, y: 150, w: 60, h: 85 };
    for (var tur = 0; tur < 2; tur++) for (var k = 1; k <= 5; k++) {
      var i = (g.dagitan + k) % 5; P[i].el.push(g.deste.pop());
      pokerCiz(); ses("kart");
      var hedef = i === 0 ? q('[data-benim="' + tur + '"]') : q('.agm-vurgu[data-koltuk="' + i + '"]');
      if (hedef) await uc(arkaHtml(), dag, i === 0 ? yr(hedef) : (function (r) { return { x: r.x + r.w / 2 - 40, y: r.y + r.h / 2, w: 60, h: 85 }; })(yr(hedef)), 220);
      if (!g || n !== nesil) return;
    }
    durum("Kartlar dağıtıldı. Kör bahisler: " + sayiYaz(KUCUK) + " / " + sayiYaz(BUYUK) + "$");
    for (g.tur2 = 0; g.tur2 < 4; g.tur2++) {
      if (g.tur2 > 0) {
        P.forEach(function (o) { o.bahis = 0; o.oynadi = false; }); g.enYuksekBahis = 0; g.artis = BUYUK;
        var acil = g.tur2 === 1 ? 3 : 1;
        for (var a = 0; a < acil; a++) { g.deste.pop(); }
        for (var b = 0; b < acil; b++) { g.masa.push(g.deste.pop()); pokerCiz(); var bk = q('[data-board="' + (g.masa.length - 1) + '"] .agm-kart'); if (bk && bk.animate) bk.animate([{ transform: "rotateY(90deg)", opacity: 0.3 }, { transform: "rotateY(0)", opacity: 1 }], { duration: 300 }); ses("kart"); await bekle(260); }
        durum(["", "Flop açıldı.", "Turn açıldı.", "River açıldı."][g.tur2]);
      }
      var bitti = await bahisTuru(n, g.tur2 === 0 ? pokerSiradaki(bb) : pokerSiradaki(g.dagitan));
      if (!g || n !== nesil) return;
      if (bitti) break;
      if (P.filter(function (o) { return !o.cekildi && !o.allin; }).length <= 1) {
        while (g.masa.length < 5) { g.deste.pop(); g.masa.push(g.deste.pop()); pokerCiz(); ses("kart"); await bekle(300); }
        break;
      }
    }
    pokerSonu();
  }
  async function bahisTuru(n, ilk) {
    var P = g.p; g.durum = "bahis";
    var aktifler = function () { return P.filter(function (o) { return !o.cekildi; }); };
    var i = ilk, guvenlik = 0;
    while (guvenlik++ < 60) {
      if (aktifler().length === 1) return true;
      var hareketli = P.filter(function (o) { return !o.cekildi && !o.allin; });
      var tamam = hareketli.every(function (o) { return o.oynadi && o.bahis === g.enYuksekBahis; });
      if (tamam || !hareketli.length || (hareketli.length === 1 && hareketli[0].bahis >= g.enYuksekBahis && hareketli[0].oynadi)) return false;
      var o = P[i];
      if (o.cekildi || o.allin) { i = (i + 1) % 5; continue; }
      g.sira = i; pokerCiz();
      var karar;
      if (i === 0) {
        sureBaslat(0, SURE, function () { if (pokerBekleyen) { var f = pokerBekleyen; pokerBekleyen = null; f(g.enYuksekBahis > P[0].bahis ? "cekil" : "gor"); } });
        durum(g.enYuksekBahis > o.bahis ? "Sıra sende: " + sayiYaz(g.enYuksekBahis - o.bahis) + "$ gör, artır ya da çekil." : "Sıra sende: kontrol et ya da artır.");
        karar = await new Promise(function (r) { pokerBekleyen = r; }); sureDurdur();
      } else { sureBaslat(i, 1.4); await bekle(650 + Math.random() * 600); karar = botKarar(i); }
      if (!g || n !== nesil) return true;
      var gerek = Math.max(0, g.enYuksekBahis - o.bahis), etiket;
      if (karar === "cekil" && gerek === 0) karar = "gor";
      if (karar === "cekil") { o.cekildi = true; etiket = "Çekil"; }
      else if (karar === "gor") { var m = ode(i, gerek); etiket = gerek ? (o.allin ? "All-in" : "Gör") : "Kontrol"; if (m) ses("fis"); }
      else {
        var hedefB = g.enYuksekBahis + g.artis, m2 = ode(i, hedefB - o.bahis);
        if (o.bahis > g.enYuksekBahis) { g.artis = Math.max(g.artis, o.bahis - g.enYuksekBahis); g.enYuksekBahis = o.bahis; P.forEach(function (x, j) { if (j !== i) x.oynadi = false; }); }
        etiket = o.allin ? "All-in!" : "Artır"; if (m2) ses("fis");
      }
      o.oynadi = true;
      if (i === 0) fisYaz(o.fis);
      pokerCiz(); balon(i, etiket);
      await bekle(300);
      i = (i + 1) % 5;
    }
    return false;
  }
  /* el değerlendirme: [kategori, ...eşitlik bozucular] */
  function rank5(cs) {
    var v = cs.map(function (c) { return c.v; }).sort(function (a, b) { return b - a; }), say = {};
    cs.forEach(function (c) { say[c.v] = (say[c.v] || 0) + 1; });
    var gr = Object.keys(say).map(function (k) { return { v: +k, n: say[k] }; }).sort(function (a, b) { return b.n - a.n || b.v - a.v; });
    var floş = cs.every(function (c) { return c.s === cs[0].s; }), u = Array.from(new Set(v)).sort(function (a, b) { return b - a; });
    if (u.indexOf(14) >= 0) u.push(1);
    var kent = 0; for (var i = 0; i + 4 < u.length; i++) if (u[i] - u[i + 4] === 4) { kent = u[i]; break; }
    if (floş && kent) return [8, kent];
    if (gr[0].n === 4) return [7, gr[0].v, gr[1].v];
    if (gr[0].n === 3 && gr[1] && gr[1].n >= 2) return [6, gr[0].v, gr[1].v];
    if (floş) return [5].concat(v);
    if (kent) return [4, kent];
    if (gr[0].n === 3) return [3].concat(gr.map(function (x) { return x.v; }));
    if (gr[0].n === 2 && gr[1] && gr[1].n === 2) return [2, gr[0].v, gr[1].v, gr[2].v];
    if (gr[0].n === 2) return [1].concat(gr.map(function (x) { return x.v; }));
    return [0].concat(v);
  }
  function karsilastir(a, b) { for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = a[i] || 0, y = b[i] || 0; if (x !== y) return x > y ? 1 : -1; } return 0; }
  function enIyi(kartlar) {
    var best = null, n = kartlar.length;
    for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) for (var c = b + 1; c < n; c++) for (var d = c + 1; d < n; d++) for (var e = d + 1; e < n; e++) {
      var r = rank5([kartlar[a], kartlar[b], kartlar[c], kartlar[d], kartlar[e]]); if (!best || karsilastir(r, best) > 0) best = r;
    }
    return best;
  }
  var EL_AD = ["Yüksek kart", "Bir çift", "İki çift", "Üçlü", "Kent", "Floş", "Full", "Kare", "Floş kent"];
  function elGucu(i, G) {
    G = G || g;
    var o = G.p[i], el = o.el;
    if (G.masa.length < 3) {
      var hi = Math.max(el[0].v, el[1].v), lo = Math.min(el[0].v, el[1].v), s = hi / 14 * 0.45 + lo / 14 * 0.15;
      if (el[0].v === el[1].v) s += 0.35 + lo / 14 * 0.2; if (el[0].s === el[1].s) s += 0.07; if (hi - lo <= 2) s += 0.05;
      return Math.min(1, s);
    }
    var r = enIyi(el.concat(G.masa)), tabanR = G.masa.length >= 5 ? enIyi(G.masa) : [0];
    var s2 = [0.18, 0.45, 0.62, 0.74, 0.82, 0.86, 0.92, 0.97, 1][r[0]] + (r[1] || 0) / 140;
    if (karsilastir(r, tabanR) === 0) s2 -= 0.2; // el masadan geliyor
    return Math.max(0, Math.min(1, s2));
  }
  function botKarar(i, G) {
    G = G || g;
    var o = G.p[i], gerek = Math.max(0, G.enYuksekBahis - o.bahis), pot = G.p.reduce(function (s, x) { return s + x.katki; }, 0);
    var s = elGucu(i, G) + (Math.random() - 0.5) * 0.12, oran = gerek / (pot + gerek || 1);
    if (gerek === 0) return s > 0.72 && Math.random() < 0.6 ? "artir" : "gor";
    if (s < oran * 0.9 && s < 0.5) return "cekil";
    if (s > 0.8 && Math.random() < 0.5) return "artir";
    if (gerek > o.fis * 0.5 && s < 0.7) return "cekil";
    return "gor";
  }
  async function pokerSonu() {
    var P = g.p, n = nesil; g.durum = "son"; g.sira = -1; sureDurdur();
    var canli = P.map(function (o, i) { return i; }).filter(function (i) { return !P[i].cekildi; });
    var dereceler = {}, kazanilan = [0, 0, 0, 0, 0], aciklama = "";
    if (canli.length > 1) { g.goster = true; canli.forEach(function (i) { dereceler[i] = enIyi(P[i].el.concat(g.masa)); }); }
    /* yan potlar: katkı seviyelerine göre */
    var seviyeler = Array.from(new Set(P.map(function (o) { return o.katki; }).filter(function (k) { return k > 0; }))).sort(function (a, b) { return a - b; }), onceki = 0;
    seviyeler.forEach(function (sv) {
      var potK = 0; P.forEach(function (o) { potK += Math.max(0, Math.min(o.katki, sv) - onceki); });
      var hak = canli.filter(function (i) { return P[i].katki >= sv; });
      if (!hak.length) hak = canli;
      var enI = [hak[0]];
      if (canli.length > 1) for (var k = 1; k < hak.length; k++) { var c = karsilastir(dereceler[hak[k]], dereceler[enI[0]]); if (c > 0) enI = [hak[k]]; else if (c === 0) enI.push(hak[k]); }
      var pay = Math.floor(potK / enI.length); enI.forEach(function (w, k) { kazanilan[w] += pay + (k === 0 ? potK - pay * enI.length : 0); });
      onceki = sv;
    });
    pokerCiz();
    await bekle(canli.length > 1 ? 1300 : 400); if (!g || n !== nesil) return;
    var potEl = q(".agm-pot"), potR = potEl ? yr(potEl) : { x: 900, y: 450, w: 100, h: 30 };
    for (var w = 0; w < 5; w++) if (kazanilan[w]) {
      var hedef = w === 0 ? q(".agm-vurgu[data-koltuk='0']") : q(".agm-vurgu[data-koltuk='" + w + "']");
      if (hedef) await uc('<i class="agm-fis buyuk"></i>', potR, (function (r) { return { x: r.x + r.w / 2 - 30, y: r.y + r.h / 2 - 30, w: 60, h: 60 }; })(yr(hedef)), 520);
      P[w].fis += kazanilan[w]; ses("fis");
    }
    g.sonEl = P.map(function (o, i) { return kazanilan[i] - o.katki; });
    P.forEach(function (o) { o.bahis = 0; o.katki = 0; });
    fisYaz(P[0].fis); g.bitti = true; pokerCiz();
    var kaz = kazanilan.map(function (v, i) { return v ? i : -1; }).filter(function (i) { return i >= 0; });
    var adlar = kaz.map(function (i) { return i === 0 ? "Sen" : ISIM(i); }).join(", ");
    if (canli.length > 1) aciklama = EL_AD[dereceler[kaz[0]][0]];
    else aciklama = "rakipler çekildi";
    if (kaz.indexOf(0) >= 0) { ses("kazan"); try { if (window.Puan) window.Puan.ekle("poker"); } catch (_) {} } else { try { if (window.Puan && window.Puan.katilim) window.Puan.katilim(); } catch (_) {} }
    durum((kaz.indexOf(0) >= 0 ? "Kazandın! " : adlar + " kazandı · ") + aciklama + (kaz.indexOf(0) >= 0 ? " · +" + sayiYaz(kazanilan[0]) + "$" : ""), true);
    var benimEl = g.masa.length >= 3 && !P[0].cekildi ? enIyi(P[0].el.concat(g.masa)) : null;
    await bekle(2200); if (!g || n !== nesil) return;
    pencere('<div class="agm-kupa">' + (kaz.indexOf(0) >= 0 ? "🏆" : "🃏") + "</div><h3>" + (kaz.indexOf(0) >= 0 ? "Eli kazandın!" : esc(adlar) + " kazandı") + "</h3><p class=\"agm-not\">" + esc(aciklama) + (benimEl ? " · Senin elin: " + EL_AD[benimEl[0]] : "") + "</p><table class=\"agm-tablo\"><tr><th>Oyuncu</th><th>Bu el</th><th>Fiş</th></tr>" + P.map(function (o, i) { var d = g.sonEl[i]; return "<tr" + (i === 0 ? ' class="ben"' : "") + "><td>" + esc(i ? ISIM(i) : benimAdim()) + "</td><td>" + (d > 0 ? "+" : "") + sayiYaz(d) + "</td><td><b>" + sayiYaz(o.fis) + "</b></td></tr>"; }).join("") + '</table><div class="agm-dugmeler"><button class="agm-btn altin" data-g="yeniel">Sonraki el</button><button class="agm-btn" data-g="geri">Masalara dön</button></div>');
  }

  /* ---------- stil ---------- */
  function stil() {
    if (document.getElementById("agmStil")) return;
    var s = document.createElement("style"); s.id = "agmStil";
    s.textContent = [
      "#agm{position:fixed;inset:0;z-index:30010;overflow:hidden;background:#050608;color:#fff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-user-select:none;user-select:none;touch-action:none}",
      "#agm[hidden]{display:none!important}",
      ".agm-sahne{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;overflow:clip}",
      ".agm-bulanik{position:absolute;inset:-40px;background-size:cover;background-position:center;filter:blur(24px) brightness(.55)}",
      ".agm-art{position:absolute;left:0;top:0;width:1870px;height:841px;transform-origin:0 0;overflow:hidden;overflow:clip}",
      ".agm-bg{position:absolute;inset:0;width:1870px;height:841px;pointer-events:none}",
      ".agm-masa{position:absolute;inset:0}",
      ".agm-ucus{position:absolute;inset:0;pointer-events:none;z-index:200}",
      ".agm-ucan{position:absolute;left:0;top:0;will-change:transform;filter:drop-shadow(0 10px 10px #0009)}.agm-ucan>*{width:100%!important;height:100%!important}",
      ".agm-ucan.surukle{z-index:210}",
      ".agm-hs{position:absolute;padding:0;border:0;background:transparent;border-radius:18px;cursor:pointer;-webkit-tap-highlight-color:transparent}.agm-hs:active{background:#ffffff22}",
      ".agm-otobtn{position:absolute;z-index:40;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;border:3px solid #8ab0d6;background:linear-gradient(#26324a,#0d1424);color:#dbe8ff;font:800 24px system-ui;cursor:pointer;box-shadow:0 6px 14px #000a;-webkit-tap-highlight-color:transparent}.agm-otobtn b{color:#ff9a9a}.agm-otobtn.on{border-color:#5dff8a;background:linear-gradient(#1f8a45,#0c4a22);color:#fff;box-shadow:0 0 0 4px #5dff8a40,0 6px 14px #000a}.agm-otobtn.on b{color:#c9ffd8}.agm-otobtn:active{transform:scale(.96)}",
      ".agm-yazi{position:absolute;display:flex;align-items:center;justify-content:center;text-align:center;pointer-events:none;line-height:1.05;white-space:nowrap;overflow:hidden}",
      ".agm-yazi.sayi{font:900 34px/1 system-ui;color:#fff;text-shadow:0 2px 3px #000}.agm-yazi.sayi.sol{justify-content:flex-start}",
      ".agm-yazi.isim{font:900 36px/1 system-ui;color:#fff;text-shadow:0 2px 3px #000}",
      ".agm-yazi.altin{font:900 30px/1 system-ui;color:#ffd84a;text-shadow:0 2px 3px #000;gap:6px}",
      ".agm-yazi.mini{font:800 22px/1 system-ui;color:#ffe9a8;text-shadow:0 2px 3px #000}.agm-yazi.mini.sol{justify-content:flex-start}",
      ".agm-yazi.plaka{flex-direction:column;gap:3px}.agm-yazi.plaka b{font:900 24px/1 system-ui;color:#fff;text-shadow:0 2px 2px #000}.agm-yazi.plaka small{font:700 19px/1 system-ui;color:#ffe9a8}",
      ".agm-yazi.pil{font:800 26px/1 system-ui;color:#fff;gap:8px;text-shadow:0 2px 3px #000}.agm-yazi.ad{font:800 20px/1 system-ui;color:#ffe9a8;text-shadow:0 2px 3px #000,0 0 6px #000}.agm-yazi.soluk{opacity:.45}",
      ".agm-coin{display:inline-block;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3a0,#f2b51c 50%,#a86a00);box-shadow:inset 0 -2px 0 #7a4a00,0 1px 2px #000}",
      ".agm-durum{position:absolute;left:var(--dx,935px);top:var(--dy,150px);transform:translate(-50%,-50%) scale(.9);white-space:nowrap;padding:10px 26px;border-radius:999px;background:#070b14e8;border:2px solid #e9c46a;font:800 26px/1.2 system-ui;color:#fff;text-align:center;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:150;box-shadow:0 8px 20px #000a}",
      ".agm-durum.on{opacity:1;transform:translate(-50%,-50%) scale(1)}",
      "#agm.agm-okey .agm-durum{--dx:935px;--dy:181px;background:none;border:0;box-shadow:none;padding:0 10px;font-size:24px;max-width:740px;overflow:hidden;text-overflow:ellipsis;text-shadow:0 2px 3px #000;transform:translate(-50%,-50%)}#agm.agm-okey .agm-durum.on{transform:translate(-50%,-50%)}.agm-bitirhs{border-radius:24px}.agm-bitirhs.on{box-shadow:0 0 0 3px #fff6,0 0 22px 6px #ffd34f;animation:agmNabiz 1.1s infinite}@keyframes agmNabiz{50%{box-shadow:0 0 0 3px #fff3,0 0 10px 2px #ffd34f}}#agm.agm-yuzbir .agm-durum{--dx:748px;--dy:478px}#agm.agm-batak .agm-durum{--dx:935px;--dy:606px}#agm.agm-poker .agm-durum{--dx:935px;--dy:582px}",
      /* vurgu + süre */
      ".agm-vurgu{position:absolute;pointer-events:none;border-radius:22px;--k:100%}.agm-vurgu.yuv{border-radius:50%}",
      ".agm-vurgu.on{box-shadow:0 0 0 4px #7dff9a,0 0 26px 6px #7dff9acc;animation:agmNabiz 1.2s ease-in-out infinite}.agm-vurgu.on.az{box-shadow:0 0 0 4px #ff6b5b,0 0 26px 6px #ff6b5bcc}",
      ".agm-vurgu.on:after{content:'';position:absolute;left:10%;right:10%;bottom:-16px;height:8px;border-radius:6px;background:linear-gradient(90deg,#7dff9a var(--k),#ffffff33 var(--k))}",
      ".agm-vurgu.on.az:after{background:linear-gradient(90deg,#ff6b5b var(--k),#ffffff33 var(--k))}",
      "@keyframes agmNabiz{50%{filter:brightness(1.25)}}",
      ".agm-balon{position:absolute;transform:translate(-50%,-100%);padding:8px 20px;border-radius:16px;background:#fff;color:#123;font:900 26px system-ui;box-shadow:0 6px 14px #0008;white-space:nowrap;animation:agmBalon .25s ease-out;transition:opacity .4s,transform .4s;z-index:160}.agm-balon:after{content:'';position:absolute;left:50%;bottom:-10px;margin-left:-10px;border:10px solid transparent;border-bottom:0;border-top-color:#fff}.agm-balon.git{opacity:0;transform:translate(-50%,-130%)}",
      "@keyframes agmBalon{from{transform:translate(-50%,-80%) scale(.6);opacity:0}}",
      /* düğmeler */
      ".agm-btn{min-height:52px;padding:0 24px;border-radius:999px;border:2px solid #e9c46a;background:linear-gradient(#1b3f78,#0b1f45);color:#fff;font:900 22px system-ui;box-shadow:inset 0 2px #ffffff40,0 4px 10px #000a;white-space:nowrap}",
      ".agm-btn:active{transform:translateY(2px)}.agm-btn.altin{background:linear-gradient(#ffe07a,#d39a1e 55%,#9a6406);color:#2b1700}",
      ".agm-mutlak{position:absolute;min-height:0;padding:0;font-size:24px;z-index:40}",
      /* pencere (ölçeklenmemiş) */
      ".agm-pencere{position:absolute;inset:0;z-index:300;display:grid;place-items:center;background:#000a;animation:agmFade .2s}.agm-pencere[hidden]{display:none}",
      "@keyframes agmFade{from{opacity:0}}",
      ".agm-kutu{max-width:min(560px,92%);max-height:92%;overflow:auto;padding:14px 18px;border-radius:18px;border:2px solid #e9c46a;background:linear-gradient(160deg,#1c2347,#0a0d22);box-shadow:0 18px 40px #000c;text-align:center}",
      ".agm-profil{display:flex;flex-direction:column;align-items:center;min-width:270px}.agm-pfoto{border-radius:22px;border:3px solid #f6c443;box-shadow:0 0 0 2px #5a3600,0 8px 18px #000a;background-repeat:no-repeat}.agm-pfoto.yuv{border-radius:50%}.agm-pharf{display:grid;place-items:center;font:900 64px system-ui;color:#fff}.agm-plvl{margin-top:-14px;z-index:1;padding:2px 10px;border-radius:999px;background:linear-gradient(#ffe07a,#d39a1e);color:#3a2500;font:900 13px system-ui}",
      ".agm-fiskutu{display:flex;align-items:flex-end;gap:14px;margin:6px 0;padding:8px 14px;border-radius:14px;background:#ffffff10;border:1px solid #e9c46a80}.agm-fiskutu b{display:flex;align-items:center;gap:6px;font:900 24px system-ui;color:#ffe08a}.agm-fiskutu small{display:block;color:#cde;font-size:11px}",
      ".agm-kuleler{display:flex;gap:5px;align-items:flex-end}.agm-kule{position:relative;width:30px}.agm-kule i{position:absolute;left:0;width:30px;height:11px;border-radius:50%;border:2px dashed #fff;box-shadow:0 2px 0 #0008}",
      ".agm-pstat{display:flex;gap:8px;margin-bottom:4px}.agm-pstat span{padding:4px 10px;border-radius:10px;background:#ffffff10;font-size:11px;color:#cde}.agm-pstat b{display:block;font-size:17px;color:#fff}",
      ".agm-ark{text-align:left;min-width:260px}.agm-ark em{display:block;margin:6px 0 3px;font-size:11px;color:#ffe08a;font-style:normal}.agm-arks{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:10px;background:#ffffff0d;margin-bottom:4px}.agm-arks b{flex:1;font-size:14px}.agm-arks small{font-size:11px;color:#999}.agm-arks small.on{color:#7dff8a}",
      ".agm-adkapak{position:absolute;z-index:7;display:flex;align-items:center;justify-content:center;border-radius:12px;background:linear-gradient(#2b2416,#100c06);color:#fff;font:800 27px system-ui;white-space:nowrap;overflow:hidden;pointer-events:none;text-shadow:0 2px 2px #000}.agm-adkapak.alt{font-size:20px;color:#ffe08a;gap:6px}",
      ".agm-oturbtn{pointer-events:auto;cursor:pointer;z-index:45;border:2px solid #ffd24a;background:linear-gradient(#3a8f3a,#1d5a1d);color:#fff;font-weight:900;box-shadow:0 0 0 3px #ffd24a40,0 6px 14px #000a;animation:agmOturNabiz 1.4s ease-in-out infinite}",
      "@keyframes agmOturNabiz{0%,100%{filter:brightness(1)}50%{filter:brightness(1.25)}}",
      ".agm-onav{position:absolute;z-index:7;border-radius:50%;display:grid;place-items:center;color:#fff;font:900 56px system-ui;box-shadow:inset 0 0 0 4px #ffffff40;pointer-events:none}",
      ".agm-onkod{position:absolute;z-index:7;display:flex;align-items:center;justify-content:center;border-radius:999px;background:#0b1430d9;border:2px solid #7fd3ff;color:#bfe8ff;font:800 19px system-ui;pointer-events:none}",
      ".agm-kutu:has(.agm-onb){max-width:min(980px,96%);max-height:96%;overflow:hidden;padding:10px 14px}",
      ".agm-onb{display:grid;grid-template-columns:1.15fr 1fr;gap:14px;align-items:start;text-align:left}",
      ".agm-onb-sol h3{text-align:center;margin:0 0 2px}.agm-onb .agm-onkodbuyuk{text-align:center;font-size:30px;margin:0 0 6px}",
      ".agm-onb .agm-arks{padding:3px 8px;margin-bottom:3px;font-size:13px}.agm-onb .agm-arks .agm-btn{padding:3px 10px!important;font-size:12px}",
      ".agm-onb-sag{display:flex;flex-direction:column;gap:6px;min-width:0}.agm-onb-sag .ark-kutu{margin:0;max-width:none}",
      ".agm-onb-sag .agm-not{text-align:center;margin:2px 0}.agm-onb-sag .agm-dugmeler{justify-content:center;flex-wrap:wrap;margin-top:2px}",
      "@media (orientation:portrait){.agm-onb{grid-template-columns:1fr}.agm-kutu:has(.agm-onb){overflow:auto}}",
      ".agm-onkodbuyuk{font:900 34px/1.1 system-ui;letter-spacing:6px;color:#ffe08a;margin:2px 0 6px}.agm-inp{flex:1;min-width:120px;height:38px;border-radius:10px;border:2px solid #e9c46a;background:#0b0d18;color:#fff;font:700 16px system-ui;padding:0 10px;-webkit-user-select:text;user-select:text;touch-action:auto}",
      ".agm-kutu h3{margin:2px 0 6px;font:900 18px Georgia,serif;color:#ffe08a}.agm-kupa{font-size:38px;line-height:1}.agm-not{margin:6px 0;font-size:11px;color:#cde}",
      ".agm-kutu .agm-btn{min-height:34px;padding:0 14px;font-size:13px}",
      ".agm-tablo{width:100%;border-collapse:collapse;margin:6px 0;font-size:13px}.agm-tablo th{color:#9fd;font-size:11px;font-weight:700}.agm-tablo td,.agm-tablo th{padding:4px 6px;border-bottom:1px solid #ffffff1c}.agm-tablo tr.ben td{color:#ffe08a}",
      ".agm-dugmeler{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px}.agm-dugmeler.dikey{flex-direction:column;align-items:stretch;min-width:240px}",
      ".agm-kazel{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:6px 0;--tw:24px;--th:33px}.agm-grup{display:flex;gap:1px}",
      /* taşlar */
      ".agm-tas{position:relative;box-sizing:border-box;width:var(--tw);height:var(--th);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:calc(var(--tw)*.1);border-radius:calc(var(--tw)*.13);background:linear-gradient(180deg,#fffef6 0%,#f6eed8 62%,#e2d3ac 100%);box-shadow:inset 0 calc(var(--th)*-.045) 0 #cdbb8a,inset 0 2px 0 #fff,0 calc(var(--th)*.03) calc(var(--th)*.05) #000a;transition:transform .12s}",
      ".agm-tas b{font:900 calc(var(--tw)*.66)/1 'Arial Black',Arial,system-ui;letter-spacing:-1px;text-shadow:0 1px 0 #fff}",
      ".agm-tas i{margin-top:calc(var(--tw)*.02);font:400 calc(var(--tw)*.44)/1 Arial,system-ui;font-style:normal}.agm-tas i:before{content:'\\2665'}",
      ".agm-tas.r-red{color:#d4142a}.agm-tas.r-blue{color:#1557d6}.agm-tas.r-black{color:#121214}.agm-tas.r-yellow{color:#e88a00}.agm-tas.r-joker{color:#11804a}.agm-tas.r-joker i{display:none}",
      ".agm-tas.okey:after{content:'';position:absolute;right:6%;top:5%;width:12%;height:9%;border-radius:50%;background:#f4b400;box-shadow:0 0 6px #f4b400}",
      ".agm-tas.secili{transform:translateY(-16px);box-shadow:inset 0 -4px 0 #cdbb8a,0 0 0 4px #ffd34f,0 12px 18px #000a}",
      ".agm-arka{display:block;width:100%;height:100%;border-radius:12%;background:linear-gradient(180deg,#fffef6,#efe4c4 70%,#d9c795);box-shadow:inset 0 -4px 0 #c9b583,0 3px 5px #000a}",
      ".agm-yuva{position:absolute;border-radius:12px}.agm-yuva.hedefte{background:#7dff9a40;box-shadow:inset 0 0 0 4px #7dff9a}",
      ".agm-rt{display:block;touch-action:none;cursor:grab}",
      ".agm-yigin{position:absolute;display:grid;place-items:center;border-radius:12px;z-index:5}",
      ".agm-yigin.bos{box-shadow:inset 0 0 0 3px #d8f04acc,0 0 12px #d8f04a55}#agm.agm-yuzbir .agm-yigin.bos{box-shadow:inset 0 0 0 3px #4fe3ffcc,0 0 12px #4fe3ff55}",
      "#agm.agm-okey .agm-yigin[data-yigin='1'].bos{box-shadow:none}#agm.agm-yuzbir .agm-yigin[data-yigin='1'].bos,#agm.agm-yuzbir .agm-yigin[data-yigin='2'].bos{box-shadow:none}",
      ".agm-yigin>.agm-tas{position:relative;z-index:1}.agm-alt-tas{position:absolute;inset:0;border-radius:12px;background:#efe4c4;transform:translate(5px,5px) rotate(4deg);box-shadow:0 3px 4px #0009}",
      ".agm-yigin.aktif,.agm-deste.aktif{animation:agmParla 1s ease-in-out infinite}.agm-yigin.aktif{box-shadow:0 0 0 4px #7dff9a,0 0 24px #7dff9a}",
      ".agm-deste{position:absolute;border-radius:14px;cursor:pointer;z-index:5}.agm-deste.aktif{box-shadow:0 0 0 4px #7dff9a,0 0 24px #7dff9a}.agm-deste.bitirhedef{box-shadow:0 0 0 4px #ffd34f,0 0 24px #ffd34f}",
      ".agm-yigin.hedef{box-shadow:0 0 0 3px #ffd34faa,0 0 16px #ffd34f88}.hedefte{box-shadow:0 0 0 5px #7dff9a,0 0 26px #7dff9a!important}",
      "@keyframes agmParla{50%{filter:brightness(1.18)}}",
      ".agm-gost{position:absolute;z-index:4}",
      ".agm-sayac{font:900 26px/1 system-ui;color:#3a2a10;background:#f4ead0;border-radius:50%;box-shadow:inset 0 0 0 3px #8a6a2a}.agm-sayac.kucuk{font-size:20px;border-radius:12px;color:#fff;background:#0a1630e0;box-shadow:0 0 0 2px #e9c46a}",
      ".agm-balonsayi{font:900 30px/1 system-ui;color:#fff;background:#0f2c66;border-radius:14px}",
      ".agm-perler{position:absolute;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:6px;z-index:6}",
      ".agm-persatir{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.agm-persatir em{font:900 18px system-ui;color:#ffe08a;font-style:normal;min-width:70px;text-shadow:0 2px 2px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}",
      ".agm-per{display:flex;gap:2px;padding:4px;border-radius:9px;background:#0a1a33cc;box-shadow:0 0 0 2px #4fe3ff66}",
      ".agm-skorkutu{position:absolute;z-index:6;overflow:hidden}.agm-skor{display:grid;grid-template-columns:repeat(4,1fr);height:100%}",
      ".agm-skork{display:flex;flex-direction:column;align-items:center;gap:6px;padding-top:6px;font:800 18px system-ui;color:#dff}.agm-skork b{font-size:16px;color:#ffe08a}.agm-skork em{margin-top:auto;margin-bottom:8px;font-style:normal;font-weight:900;font-size:20px;color:#fff}.agm-skork.ben b,.agm-skork.ben em{color:#7dff9a}",
      /* kartlar */
      ".agm-kart{position:relative;display:block;box-sizing:border-box;width:var(--cw);height:var(--ch);border-radius:calc(var(--cw)*.08);background:linear-gradient(160deg,#fff,#f2efe6);border:1px solid #cfcab9;box-shadow:0 4px 8px #0008;color:#151515;overflow:hidden}",
      ".agm-kart.kirmizi{color:#d01030}",
      ".kk{position:absolute;display:flex;flex-direction:column;align-items:center;font-style:normal;font-size:calc(var(--cw)*.2);line-height:.95}.kk b{font:900 calc(var(--cw)*.27)/1 Georgia,'Times New Roman',serif}.kk.ust{left:6%;top:4%}.kk.alt{right:6%;bottom:4%;transform:rotate(180deg)}",
      ".ko{position:absolute;inset:0;display:grid;place-items:center;font-size:calc(var(--cw)*.56)}.ko.yuz{inset:17% 19%;border:2px solid currentColor;border-radius:6px;background:linear-gradient(160deg,#fff7df,#f0dfb0);font-size:calc(var(--cw)*.24);display:flex;flex-direction:column;align-items:center;justify-content:center}.ko.yuz b{font:900 calc(var(--cw)*.42)/1 Georgia,serif}",
      ".agm-kart.parla{box-shadow:0 0 0 5px #ffd34f,0 0 30px #ffd34f}",
      ".agm-karka{display:block;width:100%;height:100%;border-radius:10%;border:3px solid #fff;background:repeating-linear-gradient(45deg,#a3172b 0 6px,#7d0f20 6px 12px);box-shadow:0 3px 6px #0009;box-sizing:border-box}",
      ".agm-yerk{position:absolute;z-index:20}",
      ".agm-elk{position:absolute;touch-action:none;padding:0;border:0;background:none;transform:translateY(var(--dy)) rotate(var(--a));transform-origin:50% 130%;transition:transform .15s,filter .15s}",
      ".agm-elk.uygun{transform:translateY(calc(var(--dy) - 16px)) rotate(var(--a))}.agm-elk.uygun .agm-kart{box-shadow:0 0 0 3px #ffd34f,0 8px 14px #0009}.agm-elk.soluk{filter:brightness(.55)}",
      ".agm-elk.secili{transform:translateY(calc(var(--dy) - 56px)) rotate(var(--a))!important}.agm-elk.secili .agm-kart{box-shadow:0 0 0 5px #7dff9a,0 12px 20px #000a}",
      ".agm-oyna{border-radius:60px}.agm-oyna.hazir{box-shadow:0 0 0 5px #b8ff7a,0 0 30px #8dff5a;animation:agmParla 1s infinite}",
      ".agm-panel{position:absolute;transform:translate(-50%,-50%);z-index:60}",
      ".agm-ihale{display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px 22px;border-radius:26px;background:#071226ee;border:3px solid #e9c46a;box-shadow:0 14px 30px #000c}.agm-ihale b{font:900 34px Georgia,serif;color:#ffe08a}",
      ".agm-ihale>div{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;max-width:760px}",
      ".agm-btn.ihale{min-width:78px;min-height:64px;font-size:30px}.agm-btn.pas{min-height:64px;font-size:28px;background:linear-gradient(#8a2232,#4a0f18)}.agm-btn.kozb{min-width:96px;min-height:80px;font-size:50px;background:#fff;color:#111;border-color:#ccc}.agm-btn.kozb.kirmizi{color:#d01030}",
      ".agm-bilgi{position:absolute;display:flex;gap:10px;z-index:15;font:800 22px system-ui;color:#fff}.agm-bilgi span{padding:6px 16px;border-radius:999px;background:#000a;box-shadow:0 0 0 2px #e9c46a88;white-space:nowrap}",
      ".agm-koz{font-weight:900!important;background:#fff!important;color:#111!important}.agm-koz.kirmizi{color:#d01030!important}",
      ".agm-cubuk{position:absolute;border-radius:10px;background:#0a1a2f;overflow:hidden;box-shadow:inset 0 0 0 1px #ffffff33}.agm-cubuk i{display:block;height:100%;background:linear-gradient(#5fb8ff,#1f78e0)}",
      /* poker */
      ".agm-pk-arka{position:absolute;display:flex;justify-content:center;align-items:center;gap:6px;z-index:8}.agm-pk-arka .agm-karka{width:60px;height:84px;transform:rotate(-12deg)}.agm-pk-arka .agm-karka+.agm-karka{transform:rotate(10deg);margin-left:-22px}",
      ".agm-benim{position:absolute;z-index:12}.agm-benim .agm-karka{border-width:4px}.agm-benim.soluk{filter:brightness(.5)}",
      ".agm-board{position:absolute;z-index:10;border-radius:10px}",
      ".agm-pot{position:absolute;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;background:#000b;box-shadow:0 0 0 2px #e9c46a;font:900 24px system-ui;color:#ffe08a;z-index:12}",
      ".agm-fis{display:inline-block;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle,#fff 0 22%,#d6142a 23% 60%,#fff 61% 68%,#d6142a 69%);box-shadow:0 2px 3px #000a}.agm-fis.buyuk{width:100%;height:100%}",
      ".agm-bahis{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:6px;padding:4px 12px 4px 6px;border-radius:999px;background:#000a;font:800 20px system-ui;color:#fff;z-index:13;white-space:nowrap}",
      ".agm-d{position:absolute;width:42px;height:42px;border-radius:50%;background:#fff;color:#111;font:900 24px/42px system-ui;text-align:center;box-shadow:0 3px 6px #000a;z-index:14}",
      ".agm-etiket{position:absolute;transform:translateX(-50%);padding:4px 14px;border-radius:999px;background:#000c;border:2px solid #e9c46a;font:900 20px system-ui;color:#ffe08a;white-space:nowrap;z-index:20;pointer-events:none}",
      ".agm-pkb.kapali,.agm-etiket.kapali{opacity:.35}.agm-pkb.kapali{background:#0007;pointer-events:none}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ---------- masa.js'e bağla ---------- */
  /* =====================================================================
     ONLINE OKEY — Canlı Salon (tavla) gibi oda kodu, açık masa, arkadaş daveti.
     Oda yolu ortak: apps/<APP>/salon/oda/<KOD> (kurallar değişmedi; üyeler odaya yazabilir).
     Oyun durumu oda/<KOD>/okey = { s: JSON metni, v: sürüm }. Her hamle Firebase işlemiyle (transaction)
     kurallara göre uygulanır; boş / ayrılan koltukları ve süresi dolan sırayı kurucu (host) bot olarak oynar.
     ===================================================================== */
  var APP = window.ARENA_APP || "arena", ON = null, onSure = 45;
  var KOD_HARF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function kodUret() { var s = ""; for (var i = 0; i < 5; i++) s += KOD_HARF[Math.floor(Math.random() * KOD_HARF.length)]; return s; }
  function onAdim() { var ad = null; try { ad = window.Ekonomi && window.Ekonomi.ad && window.Ekonomi.ad(); } catch (_) {} if (!ad || ad === "Oyuncu") { try { var u = firebase.auth().currentUser; if (u && u.displayName) ad = u.displayName; } catch (_) {} } ad = String(ad || benimAdim() || "Oyuncu").trim().slice(0, 18); return ad && ad !== "Sen" ? ad : "Oyuncu"; }
  var onDb = null, onUid = null, onFark = 0;
  function onBaglan() {
    return new Promise(function (ok, hata) {
      var bas = Date.now();
      (function bekle() {
        try {
          if (typeof firebase !== "undefined" && firebase.apps && firebase.apps.length && firebase.database) {
            onDb = firebase.database();
            if (!onBaglan.saat) { onBaglan.saat = 1; onDb.ref(".info/serverTimeOffset").on("value", function (s) { onFark = Number(s.val()) || 0; }); }
            var u = firebase.auth().currentUser; if (u) { onUid = u.uid; ok(); return; }
            var kp = firebase.auth().onAuthStateChanged(function (x) { if (x) { kp(); onUid = x.uid; ok(); } });
            setTimeout(function () { if (!onUid) { try { firebase.auth().signInAnonymously().catch(function () {}); } catch (_) {} } }, 1500);
            setTimeout(function () { if (!onUid) hata(new Error("Oturum açılamadı")); }, 15000);
            return;
          }
        } catch (_) {}
        if (Date.now() - bas > 12000) { hata(new Error("Firebase yok")); return; }
        setTimeout(bekle, 300);
      })();
    });
  }
  function onSimdi() { return Date.now() + onFark; }
  function salon() { return onDb.ref("apps/" + APP + "/salon"); }
  function idTas(id) { if (/^s\d$/.test(id)) return { c: "joker", n: 0, id: id }; var m = /^([a-z]+)(\d+)_(\d)$/.exec(id); return m ? { c: m[1], n: +m[2], id: id } : { c: "joker", n: 0, id: id }; }
  function okeyOf(S) { var t = idTas(S.gost); return { c: t.c, n: t.n === 13 ? 1 : t.n + 1 }; }
  function botAdi(k) { return ["Bot", "Deniz06", "Kadir61", "Beltre61"][k] || "Bot"; }
  function dagit(kolt, ad, bas, elNo, top) {
    var d = deste(), gi = d.findIndex(function (t) { return t.c !== "joker"; }), gost = d.splice(gi, 1)[0];
    var el = [0, 1, 2, 3].map(function (p) { return d.splice(0, 14 + (p === bas ? 1 : 0)).map(function (t) { return t.id; }); });
    return { elNo: elNo, bas: bas, sira: bas, cekti: true, ilk: true, d: d.map(function (t) { return t.id; }), gost: gost.id, el: el, at: [[], [], [], []],
      kolt: kolt, ad: ad, fis: [null, null, null, null], bitti: 0, kaz: -1, son: null, top: top || [0, 0, 0, 0], t: onSimdi() };
  }
  function enKotuO(el, okey) {
    var enI = null, enP = -Infinity;
    el.forEach(function (t) { if (t.c === "joker" || (t.c === okey.c && t.n === okey.n)) return; var p = C.puanla(el.filter(function (x) { return x !== t; }), okey, "cover"); if (p > enP) { enP = p; enI = t; } });
    return enI || el[el.length - 1];
  }
  /* Saf kural uygulayıcı: geçersiz hamlede null döner (işlem iptal). */
  function uygula(S0, h) {
    var S = JSON.parse(JSON.stringify(S0)), k = h.k;
    if (h.tip === "koltuk") { if (S.kolt[k] && S.kolt[k] !== h.eski) return null; S.kolt[k] = h.uid; S.ad[k] = h.ad; return S; }
    if (h.tip === "fis") { if (S.kolt[k] !== h.uid) return null; S.fis = S.fis || [null, null, null, null]; S.fis[k] = h.v; return S; }
    if (S.bitti || S.sira !== k) return null;
    if (h.t != null && S.t !== h.t) return null;
    var okey = okeyOf(S);
    if (h.tip === "cek") {
      if (S.cekti) return null;
      var t;
      if (h.y) { t = S.at[(k + 3) % 4].pop(); if (!t) return null; }
      else { if (!S.d.length) { S.bitti = 1; S.kaz = -1; S.son = [0, 0, 0, 0]; return S; } t = S.d.pop(); }
      S.el[k].push(t); S.cekti = true; S.ilk = false; S.cekKaynak = h.y ? "y" : "d"; return S;
    }
    if (h.tip === "at") {
      if (!S.cekti) return null;
      var i = S.el[k].indexOf(h.id); if (i < 0) return null;
      S.el[k].splice(i, 1); S.at[k].push(h.id); S.sira = (k + 1) % 4; S.cekti = false; S.ilk = false; S.t = h.zaman || onSimdi(); S.cekKaynak = null; return S;
    }
    if (h.tip === "bitir") {
      if (!S.cekti || S.el[k].length !== 15 || S.el[k].indexOf(h.id) < 0) return null;
      var kalan = S.el[k].filter(function (x) { return x !== h.id; }).map(idTas), sekil = C.okeyBitti(kalan, okey);
      if (!sekil) return null;
      var bt = idTas(h.id);
      S.el[k] = S.el[k].filter(function (x) { return x !== h.id; });
      S.bitti = 1; S.kaz = k; S.sekil = sekil; S.okeyAtti = bt.c === okey.c && bt.n === okey.n; S.bitenTas = h.id;
      S.son = [0, 0, 0, 0]; S.son[k] = S.okeyAtti ? 2 : 1; S.top[k] += S.son[k]; return S;
    }
    if (h.tip === "oto") {
      if (!S.cekti) {
        var al = false;
        if (h.akil) { var onc = S.at[(k + 3) % 4], ust = onc[onc.length - 1]; if (ust) { var el1 = S.el[k].map(idTas); al = enIyiSonraO(el1.concat([idTas(ust)]), okey) > C.puanla(el1, okey, "cover") + 6; } }
        S = uygula(S, { tip: "cek", k: k, y: al }); if (!S || S.bitti) return S;
      }
      var el = S.el[k].map(idTas);
      if (h.akil && el.length === 15) for (var j = 0; j < el.length; j++) { if (C.okeyBitti(el.filter(function (_, x) { return x !== j; }), okey)) return uygula(S, { tip: "bitir", k: k, id: el[j].id }); }
      var atO = enKotuO(el, okey);
      if (h.hata && Math.random() < h.hata) { var nw = el.filter(function (x) { return !(x.c === okey.c && x.n === okey.n); }); if (nw.length) atO = nw[Math.floor(Math.random() * nw.length)]; }
      return uygula(S, { tip: "at", k: k, id: atO.id, zaman: h.zaman });
    }
    return null;
  }
  function enIyiSonraO(el, okey) { var m = -Infinity; el.forEach(function (t) { m = Math.max(m, C.puanla(el.filter(function (x) { return x !== t; }), okey, "cover")); }); return m; }
  function onHamle(h) {
    if (!ON) return Promise.resolve(false);
    var ref = ON.ref.child(ON.oy), oy = ON.oy;
    return new Promise(function (res) {
      ref.transaction(function (cur) {
        if (!cur || !cur.s) return;
        var S; try { S = JSON.parse(cur.s); } catch (_) { return; }
        var Y = onUygula(oy, S, h); if (!Y) return;
        return { s: JSON.stringify(Y), v: (cur.v || 0) + 1 };
      }, function (err, ok) { res(!err && ok); }, false);
    });
  }

  /* =====================================================================
     ONLINE BATAK + POKER (sahip 2026-12-03: "Çevir") — okey ile aynı oda/işlem düzeni.
     Durum oda/<KOD>/batak ya da oda/<KOD>/poker = { s: JSON, v }; kartlar kimlikle ("♠A") tutulur.
     ===================================================================== */
  function kartOf(id) { var s0 = id.charAt(0), r = id.slice(1); return { s: s0, r: r, v: RUTBE.indexOf(r) + 2, id: id }; }
  function kartIdler(a) { return a.map(function (c) { return c.id; }); }
  function onKoltukSay(oy) { return oy === "poker" ? 5 : 4; }
  function botAdiK(oy, k) { return ((IS[oy] || IS.okey)[k] || "Bot"); }
  /* ---------- batak ---------- */
  function batakDagit(kolt, ad, dagitan, elNo, top) {
    var d = kartDeste();
    return { oy: "batak", elNo: elNo, dagitan: dagitan, asama: "ihale", el: [0, 1, 2, 3].map(function () { return kartIdler(d.splice(0, 13)); }),
      ihale: [0, 0, 0, 0], pas: [false, false, false, false], enYuksek: 0, alan: -1, koz: "", kozKirildi: false, yer: [], yerTam: false,
      sira: (dagitan + 1) % 4, aldi: [0, 0, 0, 0], top: top || [0, 0, 0, 0], son: null, kolt: kolt, ad: ad, bitti: 0, t: onSimdi() };
  }
  function batakGorunum(S) { return { eller: S.el.map(function (e) { return e.map(kartOf); }), yer: S.yerTam ? [] : S.yer.map(function (x) { return { p: x.p, c: kartOf(x.c) }; }), koz: S.koz, kozKirildi: S.kozKirildi, alan: S.alan }; }
  function batakUygula(S0, h) {
    var S = JSON.parse(JSON.stringify(S0)), k = h.k;
    if (h.tip === "koltuk") { if (S.kolt[k] && S.kolt[k] !== h.eski) return null; S.kolt[k] = h.uid; S.ad[k] = h.ad; return S; }
    if (S.bitti || S.sira !== k) return null;
    if (h.t != null && S.t !== h.t) return null;
    if (h.tip === "oto") {
      var G = batakGorunum(S);
      if (S.asama === "ihale") {
        var alt = Math.max(5, S.enYuksek + 1), n = 0;
        if (h.akil) { var tahmin = Math.floor(3.2 + guc(G.eller[k]) * 1.25); n = tahmin >= alt ? alt : 0; }
        return batakUygula(S, { tip: "ihale", k: k, n: n });
      }
      if (S.asama === "koz") return batakUygula(S, { tip: "koz", k: k, s: enIyiKoz(G.eller[k]) });
      var y = yasal(G.eller[k], G.yer, G), c = h.akil ? (h.hata && Math.random() < h.hata ? y[Math.floor(Math.random() * y.length)] : botKart(k, G)) : y[y.length - 1];
      return batakUygula(S, { tip: "kart", k: k, id: c.id });
    }
    S.t = onSimdi();
    if (h.tip === "ihale") {
      if (S.asama !== "ihale") return null;
      var nn = Number(h.n) | 0;
      if (nn) { if (nn < Math.max(5, S.enYuksek + 1) || nn > 13) return null; S.ihale[k] = nn; S.enYuksek = nn; S.alan = k; } else S.pas[k] = true;
      var aktif = [0, 1, 2, 3].filter(function (p) { return !S.pas[p]; });
      if (!aktif.length) { var Y = batakDagit(S.kolt, S.ad, (S.dagitan + 1) % 4, S.elNo, S.top); Y.yeniden = 1; return Y; }
      if (S.enYuksek && aktif.length === 1) { S.asama = "koz"; S.sira = S.alan; return S; }
      for (var j = 1; j <= 4; j++) { var p = (k + j) % 4; if (!S.pas[p] && !(S.alan === p && S.enYuksek)) { S.sira = p; return S; } }
      S.asama = "koz"; S.sira = S.alan; return S;
    }
    if (h.tip === "koz") {
      if (S.asama !== "koz" || k !== S.alan || RENKLER.indexOf(h.s) < 0) return null;
      S.koz = h.s; S.asama = "oyun"; S.sira = S.alan; return S;
    }
    if (h.tip === "kart") {
      if (S.asama !== "oyun") return null;
      if (S.yerTam) { S.yer = []; S.yerTam = false; }
      var G2 = batakGorunum(S), el = G2.eller[k], c2 = el.filter(function (x) { return x.id === h.id; })[0];
      if (!c2 || yasal(el, G2.yer, G2).indexOf(c2) < 0) return null;
      S.el[k].splice(S.el[k].indexOf(h.id), 1);
      if (c2.s === S.koz) S.kozKirildi = true;
      S.yer.push({ p: k, c: h.id });
      if (S.yer.length < 4) { S.sira = (k + 1) % 4; return S; }
      var w = kazananKart(S.yer.map(function (x) { return { p: x.p, c: kartOf(x.c) }; }), S.koz).p;
      S.aldi[w]++; S.yerTam = true; S.sira = w; S.sonAlan = w;
      if (!S.el[w].length) {
        var son = [0, 1, 2, 3].map(function (p) { return p === S.alan ? (S.aldi[p] >= S.enYuksek ? S.aldi[p] : -S.enYuksek) : S.aldi[p]; });
        son.forEach(function (v, p) { S.top[p] += v; }); S.son = son; S.asama = "bitti"; S.bitti = 1; S.sira = -1;
      }
      return S;
    }
    return null;
  }
  /* ---------- poker ---------- */
  /* Online poker fişi hesaptaki altına bağlı (sahip 2026-12-03): 1 🪙 = 100$ masa fişi (sahip 2026-12-03 oranı 1.000$→100$). İnsan koltuğu altınıyla oturur,
     el bitince kazandığı/kaybettiği fiş altın olarak hesabına işlenir; en az 20 🪙 (2 büyük kör) yoksa o eli izler. Botlar masa fişiyle oynar. */
  var ON_FIS = 1000000, ALTIN_FIS = 100;
  function pokerDagit(kolt, ad, dagitan, elNo, fisler) {
    var d = kartDeste(), P = [0, 1, 2, 3, 4].map(function (i) {
      var x = fisler ? fisler[i] : ON_FIS, insan = !!x && typeof x === "object", f = insan ? x.f : x;
      var o = { fis: f, el: [], bahis: 0, katki: 0, cekildi: false, allin: false, oynadi: false };
      if (insan) { if (f < BUYUK * 2) { o.cekildi = true; o.disari = true; } } else if (!(f >= BUYUK * 2)) o.fis = ON_FIS;
      return o;
    });
    for (var tur = 0; tur < 2; tur++) for (var k = 1; k <= 5; k++) { var di = (dagitan + k) % 5; if (!P[di].disari) P[di].el.push(d.pop().id); }
    var kb = pokerSiradaki(dagitan, P), bb = pokerSiradaki(kb, P);
    ode(kb, KUCUK, P); ode(bb, BUYUK, P);
    return { oy: "poker", elNo: elNo, dagitan: dagitan, d: kartIdler(d), masa: [], p: P, tur2: 0, enY: BUYUK, artis: BUYUK, sira: pokerSiradaki(bb, P),
      kolt: kolt, ad: ad, bitti: 0, goster: false, son: null, t: onSimdi() };
  }
  function pokerGorunum(S) { return { p: S.p.map(function (o) { return { fis: o.fis, el: o.el.map(kartOf), bahis: o.bahis, katki: o.katki, cekildi: o.cekildi, allin: o.allin }; }), masa: S.masa.map(kartOf), enYuksekBahis: S.enY }; }
  function pokerShowdown(S) {
    var P = S.p, canli = [0, 1, 2, 3, 4].filter(function (i) { return !P[i].cekildi; }), der = {}, kaz = [0, 0, 0, 0, 0];
    var masa = S.masa.map(kartOf);
    if (canli.length > 1) canli.forEach(function (i) { der[i] = enIyi(P[i].el.map(kartOf).concat(masa)); });
    var sv = Array.from(new Set(P.map(function (o) { return o.katki; }).filter(function (x) { return x > 0; }))).sort(function (a, b) { return a - b; }), onc = 0;
    sv.forEach(function (lv) {
      var pot = 0; P.forEach(function (o) { pot += Math.max(0, Math.min(o.katki, lv) - onc); });
      var hak = canli.filter(function (i) { return P[i].katki >= lv; }); if (!hak.length) hak = canli;
      var en = [hak[0]];
      if (canli.length > 1) for (var x = 1; x < hak.length; x++) { var c = karsilastir(der[hak[x]], der[en[0]]); if (c > 0) en = [hak[x]]; else if (c === 0) en.push(hak[x]); }
      var pay = Math.floor(pot / en.length); en.forEach(function (w, j) { kaz[w] += pay + (j === 0 ? pot - pay * en.length : 0); });
      onc = lv;
    });
    var fark = P.map(function (o, i) { return kaz[i] - o.katki; });
    P.forEach(function (o, i) { o.fis += kaz[i]; o.bahis = 0; o.katki = 0; });
    var kz = kaz.map(function (v, i) { return v ? i : -1; }).filter(function (i) { return i >= 0; });
    S.son = { kaz: kz, fark: fark, el: canli.length > 1 && kz.length ? der[kz[0]][0] : -1 };
    S.goster = canli.length > 1; S.bitti = 1; S.sira = -1;
    return S;
  }
  function pokerIlerle(S, i) {
    var P = S.p;
    for (var guv = 0; guv < 12; guv++) {
      if (P.filter(function (o) { return !o.cekildi; }).length === 1) return pokerShowdown(S);
      var har = P.filter(function (o) { return !o.cekildi && !o.allin; });
      var tamam = !har.length || har.every(function (o) { return o.oynadi && o.bahis === S.enY; }) || (har.length === 1 && har[0].bahis >= S.enY && har[0].oynadi);
      if (!tamam) { for (var j = 0; j < 5; j++) { var x = (i + j) % 5; if (!P[x].cekildi && !P[x].allin) { S.sira = x; return S; } } }
      if (har.length <= 1 || S.tur2 >= 3) { while (S.masa.length < 5) { S.d.pop(); S.masa.push(S.d.pop()); } return pokerShowdown(S); }
      S.tur2++; P.forEach(function (o) { o.bahis = 0; o.oynadi = false; }); S.enY = 0; S.artis = BUYUK;
      var acil = S.tur2 === 1 ? 3 : 1; S.d.pop(); for (var b = 0; b < acil; b++) S.masa.push(S.d.pop());
      i = pokerSiradaki(S.dagitan, P);
    }
    return S;
  }
  function pokerUygula(S0, h) {
    var S = JSON.parse(JSON.stringify(S0)), k = h.k;
    if (h.tip === "koltuk") { if (!S.bitti || (S.kolt[k] && S.kolt[k] !== h.eski)) return null; S.kolt[k] = h.uid; S.ad[k] = h.ad; return S; } // el ortasında bot koltuğu (ve fişi) devralınmaz
    if (S.bitti || S.sira !== k) return null;
    if (h.t != null && S.t !== h.t) return null;
    var o = S.p[k], gerek = Math.max(0, S.enY - o.bahis), a = h.a;
    if (h.tip === "oto") a = h.akil ? botKarar(k, pokerGorunum(S)) : (gerek ? "cekil" : "gor");
    else if (h.tip !== "karar") return null;
    if (o.cekildi || o.allin) return null;
    if (a === "cekil" && gerek === 0) a = "gor";
    if (a === "cekil") o.cekildi = true;
    else if (a === "gor") ode(k, gerek, S.p);
    else if (a === "artir") {
      ode(k, S.enY + S.artis - o.bahis, S.p);
      if (o.bahis > S.enY) { S.artis = Math.max(S.artis, o.bahis - S.enY); S.enY = o.bahis; S.p.forEach(function (x, j) { if (j !== k) x.oynadi = false; }); }
    } else return null;
    o.oynadi = true; S.son1 = { k: k, a: a === "cekil" ? "Çekil" : a === "gor" ? (gerek ? (o.allin ? "All-in" : "Gör") : "Kontrol") : (o.allin ? "All-in!" : "Artır") };
    S.t = onSimdi();
    return pokerIlerle(S, (k + 1) % 5);
  }
  function onUygula(oy, S, h) { return oy === "batak" ? batakUygula(S, h) : oy === "poker" ? pokerUygula(S, h) : uygula(S, h); }
  function pokerFisleri(kolt, eski, v) {
    return kolt.map(function (u, i) {
      var e = eski && eski.p[i];
      if (!u) return e && !e.disari && e.fis >= BUYUK * 2 ? e.fis : ON_FIS;
      var a = v && v.altin ? v.altin[u] : null, hesap = a != null ? Math.max(0, Math.floor(Number(a) || 0)) * ALTIN_FIS : 0;
      var f = e && eski.kolt[i] === u && !e.disari ? (a != null ? Math.min(e.fis, hesap) : e.fis) : hesap;
      if (f < BUYUK * 2 && hesap > f) f = hesap;
      return { f: f };
    });
  }
  function onDagit(oy, kolt, ad, bas, elNo, eski, v) {
    if (oy === "batak") return batakDagit(kolt, ad, bas, elNo, eski && eski.top);
    if (oy === "poker") return pokerDagit(kolt, ad, bas, elNo, pokerFisleri(kolt, eski, v));
    var Y = dagit(kolt, ad, bas, elNo, eski && eski.top); if (eski) Y.fis = eski.fis; return Y;
  }

  /* ---------- oda kur / katıl / çık ---------- */
  var ON_OYUN = { okey: "Okey", batak: "Batak", poker: "Poker" };
  function onSahne(oy, yalnizZemin) {
    oy = ON_OYUN[oy] && oy !== "poker" ? oy : "okey";
    if (!yalnizZemin) {
      kur(); nesil++; sureDurdur(); g = null; pencere(null);
      var eskiKok = document.getElementById("arena-table-modal"); if (eskiKok) { eskiKok.hidden = true; eskiKok.setAttribute("hidden", ""); }
      kok.hidden = false; yatayKilitle();
    }
    kok.className = "agm-" + oy;
    var src = "assets/masa-gercek/" + oy + ".webp?v=" + (oy === "poker" ? "2" : oy === "okey" ? "3" : "1"); kok.querySelector(".agm-bg").src = src; kok.querySelector(".agm-bulanik").style.backgroundImage = "url(" + src + ")";
    olcu(); masaEl.innerHTML = "";
    if (!yalnizZemin) try { history.pushState({ agm: oy }, "", location.pathname + location.search + "#masa-" + oy); } catch (_) {}
  }
  function onHata(e) { durum("Çevrimiçi bağlantı kurulamadı" + (e && e.message ? " (" + String(e.message).slice(0, 50) + ")" : "") + ". İnternetini kontrol et.", true); }
  // Batak uses the exact same server room code in every entry point. RTDB rules
  // validate chat ownership on room-level writes, so transact only the seat/game
  // child, then reconcile a concurrent lobby->game start using authoritative state.
  function batakKoltukNo(v, uid) {
    if (!v) return -1;
    if (v.batak && v.batak.s) { try { return JSON.parse(v.batak.s).kolt.indexOf(uid); } catch (_) { return -1; } }
    var ko = v.koltuk || {}; for (var k = 0; k < 4; k++) if (ko[k] === uid) return k;
    return -1;
  }
  function batakYer(kolt, eski, uyeler, uid, istek) {
    var own = kolt.indexOf(uid); if (own >= 0) return own;
    function bos(k) { var u = kolt[k]; return !u || (eski[k] === u && !uyeler[u]); }
    if (istek != null) { var k = Number(istek); return Number.isInteger(k) && k >= 0 && k < 4 && bos(k) ? k : -1; }
    for (var i = 0; i < 4; i++) if (bos(i)) return i;
    return -1;
  }
  function batakOtur(ref, uid, istek, ad) {
    var keep, son;
    function oyunKoltuk(v, tercih) {
      var V = v.batak, eski;
      try { eski = JSON.parse(V.s).kolt; } catch (_) { return Promise.resolve(false); }
      return ref.child("batak").transaction(function (cur) {
        if (!cur || !cur.s) return cur === null ? null : undefined;
        var S; try { S = JSON.parse(cur.s); } catch (_) { return; }
        var k = batakYer(S.kolt, eski, v.uye || {}, uid, tercih);
        if (k < 0) return;
        if (S.kolt[k] === uid) return cur;
        S.kolt[k] = uid; S.ad[k] = ad;
        return { s: JSON.stringify(S), v: (cur.v || 0) + 1 };
      }, undefined, false).then(function (r) { return r.committed && r.snapshot.val() && JSON.parse(r.snapshot.val().s).kolt.indexOf(uid) >= 0; });
    }
    // A live subscription keeps RTDB's transaction cache populated through first join.
    return new Promise(function (ok, fail) { keep = ref.on("value", function (s) { son = s.val(); ok(s); }, fail); }).then(function (s) {
      var v = s.val(); if (!v || v.oyun !== "batak" || !uyeVar(v, uid)) return false;
      if (v.batak && v.batak.s) return oyunKoltuk(v, istek);
      var ko = v.koltuk || {}, eski = [0, 1, 2, 3].map(function (i) { return ko[i] || ""; });
      return ref.child("koltuk").transaction(function (cur) {
        var c = cur || {}, kolt = [0, 1, 2, 3].map(function (i) { return c[i] || ""; });
        var k = batakYer(kolt, eski, v.uye || {}, uid, istek); if (k < 0) return;
        if (kolt[k] === uid) return c;
        c[k] = uid; return c;
      }, undefined, false).then(function (r) {
        var c = r.snapshot.val() || {}, k = [0, 1, 2, 3].findIndex(function (i) { return c[i] === uid; });
        if (!r.committed || k < 0) return false;
        // A hand may have started while reserving the lobby seat. If so, claim the
        // corresponding live seat; never write a new room or reset the hand.
        return ref.once("value").then(function (fresh) { son = fresh.val() || son; return son && son.batak && son.batak.s ? oyunKoltuk(son, k).then(function (ok) { return ok || oyunKoltuk(son, null); }) : true; });
      });
    }).finally(function () { if (keep) ref.off("value", keep); });
  }
  var onIstek = null;
  function onlineKur(acik, oy, cb, hata) {
    oy = ON_OYUN[oy] && oy !== "poker" ? oy : "okey";
    if (onIstek) return onIstek.p;
    if (ON) onCik(true);
    onSahne(oy); pencere('<h3>🌍 Online masa</h3><p class="agm-not">Masa kuruluyor…</p>');
    var req = { tip: "kur", oy: oy }; onIstek = req;
    req.p = onBaglan().then(function () {
      var deneme = 0;
      return new Promise(function (ok, red) {
        (function dene() {
          if (onIstek !== req) return red(new Error("İptal edildi"));
          var kod = kodUret(), ref = salon().child("oda/" + kod), oturum = kodUret() + kodUret(), uye = {}, uid = onUid;
          uye[uid] = { ad: onAdim(), foto: "", t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum };
          ref.transaction(function (cur) { if (cur) return; return { kur: uid, oyun: oy, tip: oy, acik: acik !== false, durum: "bekliyor", t: Date.now(), uye: uye, koltuk: { 0: uid } }; }, function (err, confirmed) {
            if (err || !confirmed) { if (++deneme < 4 && !err) dene(); else red(err || new Error("Masa kurulamadı")); return; }
            if (onIstek !== req) { ref.child("uye/" + uid).transaction(function (m) { if (m && m.oturum === oturum) return null; }).catch(function () {}); return red(new Error("İptal edildi")); }
            onGir(kod, oturum, oy); ok(kod);
          }, false);
        })();
      });
    }).then(function (kod) { if (onIstek === req) onIstek = null; if (cb) cb(kod); return kod; }).catch(function (e) { if (onIstek === req) { onIstek = null; pencere(null); onHata(e); } if (hata) hata(e); return null; });
    return req.p;
  }
  function onlineKatil(kod) {
    kod = String(kod || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
    if (kod.length !== 5) { durum("Oda kodu 5 karakter olmalı."); return; }
    if (onIstek) { if (onIstek.kod === kod) return onIstek.p; durum("Önce devam eden bağlantıyı bekle.", true); return; }
    if (ON && ON.kod === kod) { if (ON.oy === "batak" && ON.v && batakKoltukNo(ON.v, onUid) < 0) return onOtur(null); return Promise.resolve(kod); }
    if (ON) onCik(true);
    onSahne(); pencere('<div data-onbaglan></div><h3>🌍 Online masa</h3><p class="agm-not">' + kod + " odasına bağlanılıyor…</p>");
    var req = { tip: "katil", kod: kod }; onIstek = req;
    req.p = onBaglan().then(function () {
      var ref = salon().child("oda/" + kod), uid = onUid;
      return ref.once("value").then(function (s) {
        if (onIstek !== req) return null;
        var v = s.val();
        if (!v) throw new Error("Bu kodla bir oda bulunamadı (kapanmış olabilir).");
        if (v.oyun === "poker") throw new Error("Poker ARENA'dan kaldırıldı.");
        if (!ON_OYUN[v.oyun]) { onIstek = null; kapat(); if (window.ArenaOda) window.ArenaOda.katil(kod); return null; }
        var oy = v.oyun;
        if (oy !== "okey") onSahne(oy, true);
        var benVar = v.uye && v.uye[uid];
        if (!benVar && Object.keys(v.uye || {}).length >= 8) throw new Error("Masa dolu.");
        var oturum = kodUret() + kodUret(), ad = onAdim();
        return ref.child("uye/" + uid).set({ ad: ad, foto: "", t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum }).then(function () {
          // A Batak invitation accepts a real available seat. If full, the same room opens as spectator.
          return oy === "batak" ? batakOtur(ref, uid, null, ad) : false;
        }).then(function () {
          if (onIstek !== req) { return ref.child("uye/" + uid).transaction(function (m) { if (m && m.oturum === oturum) return null; }).then(function () { return null; }); }
          onGir(kod, oturum, oy); return kod;
        });
      });
    }).then(function (kod) { if (onIstek === req) onIstek = null; return kod; }).catch(function (e) { if (onIstek === req) { onIstek = null; pencere(null); onHata(e); } return null; });
    return req.p;
  }
  function onGir(kod, oturum, oy) {
    var ref = salon().child("oda/" + kod);
    oy = ON_OYUN[oy] && oy !== "poker" ? oy : "okey";
    ON = { oy: oy, n: onKoltukSay(oy), kod: kod, ref: ref, uid: onUid, seat: -1, ver: -1, v: null, S: null, oturum: oturum, dinle: [], botT: null, sonucEl: 0, bekleHtml: "" };
    var cb = ref.on("value", function (s) { if (!ON || ON.kod !== kod || ON.oturum !== oturum) return; var v = s.val(); if (!v) { onCik(true); durum("Masa kapandı.", true); return; } ON.v = v; onGuncelle(); }, function (e) { onHata(e); });
    ON.dinle.push(function () { ref.off("value", cb); });
    var onO = ON; ON.dinle.push(function () { clearTimeout(onO.bekT); clearInterval(onO.sayacT); });
    var mq = ref.child("msg").orderByChild("t").startAt(onSimdi() - 5000), mcb = mq.on("child_added", function (s) { var m = s.val(); if (m && ON) mesajGeldi(m); });
    ON.dinle.push(function () { mq.off("child_added", mcb); });
    var uyeRef = ref.child("uye/" + onUid);
    try { uyeRef.onDisconnect().remove(); } catch (_) {}
    var bcb = onDb.ref(".info/connected").on("value", function (s) {
      if (!s.val() || !ON || ON.kod !== kod) return;
      try { uyeRef.onDisconnect().remove(); } catch (_) {}
      uyeRef.child("oturum").once("value").then(function (x) { if (ON && ON.kod === kod && !x.exists()) uyeRef.set({ ad: onAdim(), foto: "", t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum }).catch(function () {}); }).catch(function () {});
    });
    ON.dinle.push(function () { onDb.ref(".info/connected").off("value", bcb); try { uyeRef.onDisconnect().cancel(); } catch (_) {} });
    if (window.ArenaSesliSohbet) { window.ArenaSesliSohbet.gir(ref, kod, oturum, onUid); ON.dinle.push(function () { window.ArenaSesliSohbet.cik(kod); }); }
  }
  function onCik(sessiz) {
    var o = ON; if (!o) return; ON = null;
    if (o.oy === "poker" && o.S && !o.S.bitti && !o.izle && o.S.kolt[o.seat] === o.uid) {
      var kayip = Math.round((o.S.p[o.seat].katki || 0) / ALTIN_FIS);
      try { sessionStorage.setItem(pkHesapAnahtar(o.kod, o.S.elNo), "1"); } catch (_) {}
      if (kayip) try { if (window.Ekonomi && window.Ekonomi.ekle) window.Ekonomi.ekle(-kayip); } catch (_) {}
    }
    clearTimeout(o.botT); o.dinle.forEach(function (f) { try { f(); } catch (_) {} });
    var v = o.v || {}, kalan = Object.keys(v.uye || {}).filter(function (u) { return u !== o.uid; });
    if (o.oy === "batak") {
      var uref = o.ref.child("uye/" + o.uid);
      uref.once("value").then(function (snap) { var m = snap.val(); if (!m || m.oturum !== o.oturum) return; return uref.remove(); }).then(function () { return o.ref.once("value"); }).then(function (snap) {
        var actual = snap.val(); if (actual && !Object.keys(actual.uye || {}).length) return o.ref.remove().then(function () { return salon().child("ilan/" + o.kod).remove(); });
      }).catch(function () {});
    } else if (!kalan.length) o.ref.remove().then(function () { return salon().child("ilan/" + o.kod).remove(); }).catch(function () {});
    else { var up = {}; if (v.kur === o.uid) up.kur = kalan[0]; up["uye/" + o.uid] = null; o.ref.update(up).catch(function () {}); }
    g = null; sureDurdur(); pencere(null);
    if (!sessiz) lobiyeDon();
  }
  function uyeVar(v, u) { return !!(u && v && v.uye && v.uye[u]); }
  function hostMu(v) { var uy = Object.keys(v.uye || {}).sort(); return v.kur === onUid || (!uyeVar(v, v.kur) && uy[0] === onUid); }
  function ilanYaz(v) {
    if (!v.acik) return;
    var kisi = Object.keys(v.uye || {}).length, key = kisi + "|" + v.durum;
    if (ON.ilanKey === key) return; ON.ilanKey = key;
    salon().child("ilan/" + ON.kod).set({ ad: (v.uye[onUid] && v.uye[onUid].ad) || onAdim(), foto: "", oyun: ON.oy, kisi: kisi, durum: v.durum || "bekliyor", t: firebase.database.ServerValue.TIMESTAMP, p: window.ArenaEslesme ? window.ArenaEslesme.profil(ON.oy) : null }).catch(function () {});
  }

  /* ---------- durumdan masayı kur ---------- */
  function onGuncelle() {
    var v = ON.v, host = hostMu(v);
    if (host && v.kur !== onUid && !uyeVar(v, v.kur)) ON.ref.child("kur").set(onUid).catch(function () {});
    if (host) ilanYaz(v);
    if (ON.oy === "poker") altinYaz();
    var V = v[ON.oy];
    if (!V || !V.s) { if (ON.oy === "batak") ON.seat = batakKoltukNo(v, onUid); onBekle(v, host); return; }
    var S; try { S = JSON.parse(V.s); } catch (_) { return; }
    clearTimeout(ON.bekT); ON.bekT = null; clearInterval(ON.sayacT); ON.sayacT = 0;
    var bag = kok.querySelector("[data-onbaglan]"); if (bag) pencere(null);
    var seat = S.kolt.indexOf(onUid);
    ON.izle = seat < 0; var yeniSeat = seat < 0 ? 0 : seat;
    if (ON.oy === "batak" && ON.izle && !ON.oturP && !ON.koltukOnarildi) {
      var ko = v.koltuk || {}, k = [0, 1, 2, 3].findIndex(function (i) { return ko[i] === onUid; });
      if (k >= 0) { ON.koltukOnarildi = true; onOtur(null); }
    }
    var eskiS = ON.seat === yeniSeat ? ON.S : null; ON.seat = yeniSeat;
    var yeniSurum = V.v !== ON.ver; ON.ver = V.v; ON.S = S;
    if (ON.oy !== "okey") { kartGuncelle(v, host, S, eskiS, yeniSurum); return; }
    if (!ON.izle && S.fis && S.fis[seat] !== altin() && !ON.fisYazildi) { ON.fisYazildi = 1; onHamle({ tip: "fis", k: seat, uid: onUid, v: altin() }); }
    gYap(S, v);
    var bek = kok.querySelector("[data-onbekle]"); if (bek) pencere(null);
    tasCiz(); onAdlar();
    if (yeniSurum && eskiS) onAnimasyon(eskiS, S);
    if (S.bitti) { sureDurdur(); if (ON.sonucEl !== S.elNo) { ON.sonucEl = S.elNo; onSonuc(S); } }
    else {
      sureBaslat(lok(S.sira), onSure); try { sure.bas = S.t - onFark; } catch (_) {}
      if (ON.sonucEl === S.elNo - 1 || kok.querySelector("[data-onsonuc]")) { var ps = kok.querySelector("[data-onsonuc]"); if (ps) pencere(null); }
      if (lok(S.sira) === 0 && !ON.izle && yeniSurum) {
        if (!S.cekti) durum(S.at[(S.sira + 3) % 4].length ? "Sıra sende: ortadan çek ya da soldaki taşı al." : "Sıra sende: ortadan taş çek.");
        else durum("Bir taş at: çift dokun ya da sağdaki yığına sürükle.");
        ses("tas");
      }
    }
    /* kurucu: botlar ve süresi dolan sıra */
    clearTimeout(ON.botT);
    if (host && !S.bitti) {
      var k = S.sira, insan = uyeVar(v, S.kolt[k]), t0 = S.t;
      if (!insan) ON.botT = setTimeout(function () { onHamle({ tip: "oto", k: k, akil: true, t: t0, zaman: onSimdi(), hata: window.ArenaZorluk ? window.ArenaZorluk.hata(ON.oy) : 0 }); }, 1100 + Math.random() * 600);
      else ON.botT = setTimeout(function () { onHamle({ tip: "oto", k: k, akil: false, t: t0, zaman: onSimdi() }); }, Math.max(600, onSure * 1000 - (onSimdi() - t0) + 2500));
    }
  }
  function lok(gp) { var n = ON.n || 4; return (gp - ON.seat + n) % n; }
  function glo(lp) { var n = ON.n || 4; return (lp + ON.seat) % n; }
  function gYap(S, v) {
    var eski = g && g.online && g.elNo === S.elNo ? g : null, okey = okeyOf(S);
    var benim = S.el[ON.seat].map(idTas);
    g = { tur: "okey", kol: 13, d: S.d.map(idTas), gosterge: idTas(S.gost), okey: okey,
      eller: [0, 1, 2, 3].map(function (lp) { return S.el[glo(lp)].map(idTas); }), atilan: [0, 1, 2, 3].map(function (lp) { return S.at[glo(lp)].map(idTas); }),
      sira: S.bitti ? -1 : lok(S.sira), baslayan: lok(S.bas), cekti: !!S.cekti, ilkTur: !!S.ilk, raf: new Array(26).fill(null), secili: eski ? eski.secili : null,
      bitti: !!S.bitti, basZaman: eski ? eski.basZaman : Date.now(), acti: [false, false, false, false], ciftActi: [false, false, false, false], perler: [], yerdenAlinan: null,
      toplam: [0, 1, 2, 3].map(function (lp) { return S.top[glo(lp)]; }), elNo: S.elNo, sonEl: S.son ? [0, 1, 2, 3].map(function (lp) { return S.son[glo(lp)]; }) : null, gecmis: [],
      online: ON, adL: [0, 1, 2, 3].map(function (lp) { return S.ad[glo(lp)] || botAdi(lp); }),
      kisiL: [0, 1, 2, 3].map(function (lp) { var u = S.kolt[glo(lp)]; return uyeVar(v, u) && u !== onUid ? { uid: u } : null; }),
      botL: [0, 1, 2, 3].map(function (lp) { return !uyeVar(v, S.kolt[glo(lp)]); }),
      fis: [0, 1, 2, 3].map(function (lp) { var f = S.fis && S.fis[glo(lp)]; return f == null ? null : f; }) };
    if (ON.izle) return;
    if (eski) {
      var ids = {}; benim.forEach(function (t) { ids[t.id] = t; });
      eski.raf.forEach(function (t, i) { if (t && ids[t.id]) { g.raf[i] = ids[t.id]; delete ids[t.id]; } });
      Object.keys(ids).forEach(function (id) { var i = bosYuva(ON.yuva); ON.yuva = null; if (i >= 0) g.raf[i] = ids[id]; });
      if (g.secili && !g.raf.some(function (t) { return t && t.id === g.secili; })) g.secili = null;
    } else { rafaKoy(benim); diz("seri", true); }
  }
  /* ---------- online batak / poker: durumdan masa ---------- */
  function rotL(a) { var out = []; for (var lp = 0; lp < ON.n; lp++) out.push(a[glo(lp)]); return out; }
  function kisiBot(S, v) {
    return {
      adL: rotL(S.kolt.map(function (u, i) { var bot = !uyeVar(v, u); return (bot ? "🤖 " : "") + (S.ad[i] || botAdiK(ON.oy, i)); })),
      kisiL: rotL(S.kolt.map(function (u) { return uyeVar(v, u) && u !== onUid ? { uid: u } : null; })),
      botL: rotL(S.kolt.map(function (u) { return !uyeVar(v, u); }))
    };
  }
  function gYapBatak(S, v) {
    var eski = g && g.online && g.tur === "batak" && g.elNo === S.elNo ? g : null, kb = kisiBot(S, v);
    var yer = S.yer.map(function (x) { return { p: lok(x.p), c: kartOf(x.c) }; });
    var benim = ON.izle ? [] : S.el[ON.seat].map(kartOf).sort(kartSirala);
    g = { tur: "batak", eller: [benim, [], [], []], dagitan: lok(S.dagitan), asama: S.asama === "bitti" ? "oyun" : S.asama,
      ihale: rotL(S.ihale), pas: rotL(S.pas), enYuksek: S.enYuksek, alan: S.alan >= 0 ? lok(S.alan) : -1, koz: S.koz || null, kozKirildi: !!S.kozKirildi,
      yer: yer, yerYasal: S.yerTam ? [] : yer, sira: S.bitti ? -1 : lok(S.sira), aldi: rotL(S.aldi), toplam: rotL(S.top), secili: eski ? eski.secili : null,
      elNo: S.elNo, sonEl: S.son ? rotL(S.son) : null, bitti: !!S.bitti, online: ON, adL: kb.adL, kisiL: kb.kisiL, botL: kb.botL, fis: [null, null, null, null] };
    if (g.secili && !benim.some(function (c) { return c.id === g.secili; })) g.secili = null;
  }
  function gYapPoker(S, v) {
    var kb = kisiBot(S, v);
    g = { tur: "poker", p: rotL(S.p).map(function (o, lp) { return { fis: o.fis, el: lp === 0 && ON.izle && !S.goster ? [] : o.el.map(kartOf), bahis: o.bahis, katki: o.katki, cekildi: o.cekildi, allin: o.allin, oynadi: o.oynadi }; }),
      masa: S.masa.map(kartOf), dagitan: lok(S.dagitan), tur2: S.tur2, enYuksekBahis: S.enY, artis: S.artis, sira: S.bitti ? -1 : lok(S.sira),
      bitti: !!S.bitti, durum: S.bitti ? "son" : "bahis", goster: !!S.goster, elNo: S.elNo, online: ON, adL: kb.adL, kisiL: kb.kisiL, botL: kb.botL, fis: [null, null, null, null, null] };
  }
  function kartCiz() {
    if (!g || !g.online) return;
    if (g.tur === "batak") { batakCiz(); if (g.sira === 0 && !ON.izle) { if (g.asama === "ihale") ihalePanel(); else if (g.asama === "koz") kozPanel(); } }
    else pokerCiz();
    var r = g.tur === "batak" ? [20, 132, 240, 36] : [22, 600, 200, 36];
    if (g.tur === "poker") r = [22, 600, 330, 36];
    masaEl.insertAdjacentHTML("beforeend", '<div class="agm-onkod" ' + bx(r) + ">🌍 " + esc(ON.kod) + (ON.izle ? " · izliyorsun" : "") + (g.tur === "poker" ? " · 1 🪙 = " + ALTIN_FIS + "$" : "") + "</div>");
    if (ON.izle && ON.S && ON.v) { var bk = botKoltuk(ON.S.kolt, ON.v); if (bk != null) masaEl.insertAdjacentHTML("beforeend", '<button class="agm-adkapak alt agm-oturbtn" data-g="onotur" data-k="' + bk + '" ' + bx([r[0], r[1] + 44, 240, 56]) + ">🪑 Boş koltuğa otur</button>"); }
  }
  function altinYaz() {
    if (!ON || ON.oy !== "poker" || !ON.v) return;
    var a = altin(), cur = ON.v.altin ? ON.v.altin[onUid] : null;
    if (cur === a || ON.altinYazilan === a) return; ON.altinYazilan = a;
    ON.ref.child("altin/" + onUid).set(a).catch(function () { if (ON) ON.altinYazilan = null; });
  }
  function pkHesapAnahtar(kod, el) { return "arenaPkHesap:" + kod + ":" + el; }
  function pkHesap(S) {
    if (ON.hesapEl === S.elNo) return; ON.hesapEl = S.elNo;
    try { var key = pkHesapAnahtar(ON.kod, S.elNo); if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch (_) {}
    var d = Math.round((S.son.fark[ON.seat] || 0) / ALTIN_FIS);
    if (d) { try { if (window.Ekonomi && window.Ekonomi.ekle) window.Ekonomi.ekle(d); } catch (_) {} durum((d > 0 ? "+" : "") + d + " 🪙 hesabına işlendi.", true); }
    ON.altinYazilan = null; altinYaz();
  }
  function kartGuncelle(v, host, S, eskiS, yeniSurum) {
    if (ON.oy === "poker") {
      var benim = !ON.izle && S.kolt[ON.seat] === onUid;
      if (benim && S.bitti && S.son) pkHesap(S);
      else if (benim && S.p[ON.seat].disari && ON.disariEl !== S.elNo) { ON.disariEl = S.elNo; durum("Altının yetersiz: oynamak için en az " + (BUYUK * 2 / ALTIN_FIS) + " 🪙 gerekli. Bu eli izliyorsun; Ücretsiz'e dokunup altın alabilirsin.", true); }
      altinYaz();
    }
    if (ON.oy === "batak") gYapBatak(S, v); else gYapPoker(S, v);
    var bek = kok.querySelector("[data-onbekle]"); if (bek) pencere(null);
    kartCiz();
    if (yeniSurum && eskiS && eskiS.elNo === S.elNo) kartAnim(eskiS, S);
    if (S.bitti) { sureDurdur(); if (ON.sonucEl !== S.elNo) { ON.sonucEl = S.elNo; kartSonuc(S); } }
    else {
      sureBaslat(lok(S.sira), onSure); try { sure.bas = S.t - onFark; } catch (_) {}
      var ps = kok.querySelector("[data-onsonuc]"); if (ps) pencere(null);
      if (lok(S.sira) === 0 && !ON.izle && yeniSurum) {
        if (ON.oy === "poker") { var o = g.p[0], gerek = Math.max(0, g.enYuksekBahis - o.bahis); durum(gerek ? "Sıra sende: " + sayiYaz(gerek) + "$ gör, artır ya da çekil." : "Sıra sende: kontrol et ya da artır."); }
        else durum(g.asama === "ihale" ? "İhale sırası sende" + (g.enYuksek ? ": " + g.enYuksek + " üstü teklif ver ya da pas geç." : ": en az 5 teklif ver ya da pas geç.") : g.asama === "koz" ? "İhaleyi aldın. Koz rengini seç." : "Sıra sende: parlayan kartlardan birini oyna.");
        ses("kart");
      }
    }
    if (ON.oy === "batak") otoKontrol();
    clearTimeout(ON.botT);
    if (!host) return;
    if (S.bitti) { var el = S.elNo; ON.botT = setTimeout(function () { if (ON && ON.S && ON.S.bitti && ON.S.elNo === el) onSonraki(); }, 9000); return; }
    var k = S.sira, insan = uyeVar(v, S.kolt[k]), t0 = S.t;
    if (!insan) ON.botT = setTimeout(function () { onHamle({ tip: "oto", k: k, akil: true, t: t0 }); }, 900 + Math.random() * 600);
    else ON.botT = setTimeout(function () { onHamle({ tip: "oto", k: k, akil: false, t: t0 }); }, Math.max(600, onSure * 1000 - (onSimdi() - t0) + 2500));
  }
  function kartAnim(a, b) {
    if (ON.oy === "batak") {
      if (b.asama === "ihale" || (a.asama === "ihale" && b.asama !== "ihale")) for (var p = 0; p < 4; p++) {
        if (b.pas[p] && !a.pas[p]) balon(lok(p), "Pas"); else if (b.ihale[p] !== a.ihale[p] && b.ihale[p]) balon(lok(p), String(b.ihale[p]));
      }
      if (b.koz && !a.koz) balon(lok(b.alan), "Koz " + b.koz);
      var son = b.yer[b.yer.length - 1];
      if (son && JSON.stringify(a.yer) !== JSON.stringify(b.yer)) {
        var lp = lok(son.p), hed = q('[data-yer="' + lp + '"] .agm-kart'), from = lp === 0 ? null : koltukRect(lp);
        if (hed && from) { hed.style.visibility = "hidden"; uc(kartHtml(kartOf(son.c)), from, yr(hed), 340).then(function () { hed.style.visibility = ""; }); }
        ses("kart");
        if (b.yerTam) { var w = lok(b.sonAlan), yk = q('[data-yer="' + w + '"] .agm-kart'); if (yk) yk.classList.add("parla"); durum((w === 0 && !ON.izle ? "Eli sen aldın" : g.adL[w] + " eli aldı") + " · " + g.aldi[w] + " el"); }
      }
    } else if (b.son1 && (!a.son1 || b.t !== a.t)) { balon(lok(b.son1.k), b.son1.a); ses(b.son1.a === "Çekil" || b.son1.a === "Kontrol" ? "kart" : "fis"); if (b.masa.length > a.masa.length) ses("kart"); }
  }
  function kartSonuc(S) {
    var ben = ON.seat, satir, baslik, kupa;
    if (ON.oy === "batak") {
      var tuttu = S.aldi[S.alan] >= S.enYuksek, kaz = !ON.izle && ((S.alan === ben && tuttu) || (S.alan !== ben && !tuttu && S.aldi[ben] >= 3));
      var adA = lok(S.alan) === 0 && !ON.izle ? "Sen" : g.adL[lok(S.alan)];
      baslik = adA + " ihaleyi " + (tuttu ? "tutturdu" : "tutturamadı") + " (" + S.aldi[S.alan] + "/" + S.enYuksek + ")"; kupa = kaz ? "🏆" : "🃏";
      if (kaz) { ses("kazan"); try { if (window.Puan) window.Puan.ekle("batak"); } catch (_) {} } else if (!ON.izle) { try { if (window.Puan && window.Puan.katilim) window.Puan.katilim(); } catch (_) {} }
      satir = '<table class="agm-tablo"><tr><th>Oyuncu</th><th>Aldığı</th><th>Bu el</th><th>Toplam</th></tr>' + [0, 1, 2, 3].map(function (lp) { var gp = glo(lp); return "<tr" + (lp === 0 && !ON.izle ? ' class="ben"' : "") + "><td>" + esc(g.adL[lp]) + (gp === S.alan ? " ★" : "") + "</td><td>" + S.aldi[gp] + "</td><td>" + (S.son[gp] > 0 ? "+" : "") + S.son[gp] + "</td><td><b>" + S.top[gp] + "</b></td></tr>"; }).join("") + "</table>";
    } else {
      var kz = S.son.kaz, benKaz = !ON.izle && kz.indexOf(ben) >= 0;
      var adlar = kz.map(function (gp) { return lok(gp) === 0 && !ON.izle ? "Sen" : g.adL[lok(gp)]; }).join(", ");
      baslik = (benKaz ? "Eli kazandın!" : adlar + " kazandı") + " · " + (S.son.el >= 0 ? EL_AD[S.son.el] : "rakipler çekildi"); kupa = benKaz ? "🏆" : "🃏";
      if (benKaz) { ses("kazan"); try { if (window.Puan) window.Puan.ekle("poker"); } catch (_) {} } else if (!ON.izle) { try { if (window.Puan && window.Puan.katilim) window.Puan.katilim(); } catch (_) {} }
      satir = '<table class="agm-tablo"><tr><th>Oyuncu</th><th>Bu el</th><th>Fiş</th></tr>' + [0, 1, 2, 3, 4].map(function (lp) { var gp = glo(lp), d = S.son.fark[gp]; return "<tr" + (lp === 0 && !ON.izle ? ' class="ben"' : "") + "><td>" + esc(g.adL[lp]) + "</td><td>" + (d > 0 ? "+" : "") + sayiYaz(d) + "</td><td><b>" + sayiYaz(S.p[gp].fis) + "</b></td></tr>"; }).join("") + '</table><p class="agm-not">Fişler hesaptaki altına bağlı: 1 🪙 = ' + ALTIN_FIS + '$. Kazanç/kayıp el bitince altınına işlenir.</p>';
    }
    durum(baslik, true);
    var el = S.elNo;
    setTimeout(function () { if (!ON || !ON.S || !ON.S.bitti || ON.S.elNo !== el) return; pencere('<div data-onsonuc></div><div class="agm-kupa">' + kupa + "</div><h3>" + esc(baslik) + "</h3>" + satir + '<p class="agm-not">Sonraki el birkaç saniye içinde kendiliğinden başlar.</p><div class="agm-dugmeler"><button class="agm-btn altin" data-g="onsonraki">Sonraki el</button><button class="agm-btn" data-g="geri">Masadan çık</button></div>'); }, ON.oy === "poker" ? 2200 : 1400);
  }
  function onBatakTik(a, b) {
    if (ON.izle) { durum("İzliyorsun: oynamak için \"Otur\" yazan koltuğa dokun."); return; }
    if (g.sira !== 0) { if (a === "kart") { g.secili = b.dataset.id; kartCiz(); } return; }
    var k = ON.seat;
    if (a === "ihale" && g.asama === "ihale") { onHamle({ tip: "ihale", k: k, n: +b.dataset.n }); return; }
    if (a === "koz" && g.asama === "koz") { onHamle({ tip: "koz", k: k, s: b.dataset.s }); return; }
    if ((a === "kart" || a === "oyna") && g.asama === "oyun") {
      var id = a === "kart" ? b.dataset.id : g.secili; if (!id) { durum("Kartı masaya sürükle, karta çift dokun ya da seçip Oyna'ya bas."); return; }
      var c = g.eller[0].filter(function (x) { return x.id === id; })[0]; if (!c) return;
      if (yasal(g.eller[0], g.yerYasal).indexOf(c) < 0) { var yy = g.yer; g.yer = g.yerYasal; durum(kuralMesaj(c)); g.yer = yy; g.secili = null; kartCiz(); return; }
      if (a === "kart" && g.secili !== id && !b.cift) { g.secili = id; kartCiz(); ses("kart"); return; }
      g.secili = null; onHamle({ tip: "kart", k: k, id: id }).then(function (ok) { if (!ok) durum("Kart oynanamadı, tekrar dene."); });
    }
  }
  function onPokerTik(a) {
    if (a === "pk-bedava") { try { if (window.Ekonomi && window.Ekonomi.dukkan) { window.Ekonomi.dukkan(); return; } } catch (_) {} durum("Altın almak için ana sayfadaki 🪙 düğmesini kullan."); return; }
    if (a === "pk-bahsis") { durum("Online masada fişin altınındır: 1 🪙 = " + ALTIN_FIS + "$."); return; }
    if (ON.izle) { durum("İzliyorsun: oynamak için \"Otur\" yazan koltuğa dokun."); return; }
    if (g.sira !== 0) return;
    var m = a === "pk-cekil" ? "cekil" : a === "pk-gor" ? "gor" : a === "pk-artir" ? "artir" : null; if (!m) return;
    onHamle({ tip: "karar", k: ON.seat, a: m }).then(function (ok) { if (!ok) durum("Hamle gönderilemedi, tekrar dene."); });
  }
  function onAdlar() {
    if (masaEl) masaEl.querySelectorAll(".agm-bekkart").forEach(function (e) { e.remove(); });
    /* görseldeki sabit isim/çip yazılarının üstüne gerçek oyuncu adları */
    var K = [null, [[1588, 296, 172, 40], [1588, 338, 172, 32]], [[905, 18, 212, 56], [905, 78, 172, 36]], [[110, 296, 172, 40], [110, 338, 172, 32]]], h = "";
    for (var p = 1; p < 4; p++) {
      var bot = g.botL[p], f = g.fis[p];
      h += '<div class="agm-adkapak" ' + bx(K[p][0]) + ">" + esc(g.adL[p]) + "</div>";
      if (bot && ON.izle) h += '<button class="agm-adkapak alt agm-oturbtn" data-g="onotur" data-k="' + glo(p) + '" ' + bx(K[p][1]) + ">🪑 Otur</button>";
      else h += '<div class="agm-adkapak alt" ' + bx(K[p][1]) + ">" + (bot ? "🤖 Bot" : f != null ? '<i class="agm-coin"></i>' + sayiYaz(f) : "🌐 Online") + "</div>";
      if (!bot) { var r = L.okey.koltuk[p], pad = Math.round(r[2] * 0.1); h += '<div class="agm-onav" style="left:' + (r[0] + pad) + "px;top:" + (r[1] + pad) + "px;width:" + (r[2] - 2 * pad) + "px;height:" + (r[3] - 2 * pad) + "px;background:" + renkAd(g.adL[p]) + '">' + esc(String(g.adL[p]).charAt(0).toLocaleUpperCase("tr-TR")) + "</div>"; }
    }
    h += '<div class="agm-onkod" ' + bx([640, 210, 160, 34]) + ">🌍 " + esc(ON.kod) + (ON.izle ? " · izliyorsun" : "") + "</div>";
    if (ON.izle && g.botL[0]) h += '<button class="agm-adkapak alt agm-oturbtn" data-g="onotur" data-k="' + glo(0) + '" ' + bx([860, 520, 280, 64]) + ">🪑 Bu koltuğa otur</button>";
    masaEl.insertAdjacentHTML("beforeend", h);
  }
  function renkAd(ad) { var h = 0; ad = String(ad || "?"); for (var i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) % 360; return "hsl(" + h + " 62% 42%)"; }
  function onAnimasyon(a, b) {
    for (var gp = 0; gp < 4; gp++) {
      var lp = lok(gp);
      if (lp !== 0 && b.at[gp].length > a.at[gp].length) {
        var hed = q('[data-yigin="' + lp + '"] .agm-tas'), from = koltukRect(lp);
        if (hed && from) { hed.style.visibility = "hidden"; (function (h2) { uc(h2.outerHTML, from, yr(h2), 380).then(function () { h2.style.visibility = ""; ses("tas"); }); })(hed); }
      }
      if (lp !== 0 && b.el[gp].length > a.el[gp].length) { var fr = b.cekKaynak === "y" ? q('[data-yigin="' + lok((gp + 3) % 4) + '"]') : q(".agm-deste"), to = koltukRect(lp); if (fr && to) { var ref = L.okey; uc('<span class="agm-arka"></span>', yr(fr), { x: to.x + to.w / 2 - ref.tw / 2, y: to.y + to.h / 2 - ref.th / 2, w: ref.tw, h: ref.th }, 380); } if (b.cekKaynak === "y") durum(g.adL[lp] + " yerdeki taşı aldı."); }
    }
  }
  function onSonuc(S) {
    var kz = S.kaz, lk = kz >= 0 ? lok(kz) : -1, ben = lk === 0 && !ON.izle;
    var baslik = kz < 0 ? "Taşlar bitti · El berabere" : ben ? "Tebrikler, eli bitirdin!" : g.adL[lk] + " eli bitirdi";
    var alt = kz >= 0 ? (S.sekil === "cift" ? "7 çiftle bitirdi." : "Seri ve gruplarla bitirdi.") + (S.okeyAtti ? " Okey atarak bitirdi: çifte puan!" : "") : "";
    if (ben) { ses("kazan"); try { if (window.Puan) window.Puan.ekle("okey"); } catch (_) {} } else if (!ON.izle) { try { if (window.Puan && window.Puan.katilim) window.Puan.katilim(); } catch (_) {} }
    var kazEl = "";
    if (kz >= 0) { var el = S.el[kz].map(idTas), ok = okeyOf(S), gr = S.sekil === "cift" ? C.ciftler(el, ok).pairs : C.coz(el, ok, "cover").sets.map(function (s) { var x = C.gecerli(s, ok); return x ? x.sira : s; }); kazEl = '<div class="agm-kazel">' + gr.map(function (x) { return '<span class="agm-grup">' + x.map(function (t) { return tasHtml(t); }).join("") + "</span>"; }).join("") + "</div>"; }
    var tab = '<table class="agm-tablo"><tr><th>Oyuncu</th><th>Bu el</th><th>Toplam</th></tr>' + [0, 1, 2, 3].map(function (p) { return "<tr" + (p === 0 ? ' class="ben"' : "") + "><td>" + esc(p ? g.adL[p] : (ON.izle ? g.adL[0] : benimAdim())) + "</td><td>" + (g.sonEl && g.sonEl[p] ? "+" + g.sonEl[p] : "—") + "</td><td><b>" + g.toplam[p] + "</b></td></tr>"; }).join("") + "</table>";
    setTimeout(function () { if (!ON || !ON.S || !ON.S.bitti) return; pencere('<div data-onsonuc></div><div class="agm-kupa">' + (ben ? "🏆" : kz < 0 ? "🤝" : "🎲") + "</div><h3>" + esc(baslik) + '</h3><p class="agm-not">' + alt + "</p>" + kazEl + tab + '<div class="agm-dugmeler"><button class="agm-btn altin" data-g="onsonraki">Sonraki el</button><button class="agm-btn" data-g="geri">Masadan çık</button></div>'); }, 650);
    durum(baslik);
  }
  function onSonraki() {
    if (!ON) return;
    var v = ON.v;
    var oy = ON.oy;
    ON.ref.child(oy).transaction(function (cur) {
      if (!cur || !cur.s) return; var S = JSON.parse(cur.s); if (!S.bitti) return;
      var kolt = S.kolt.map(function (u) { return uyeVar(v, u) ? u : ""; }), ad = S.ad.map(function (a, i) { return kolt[i] ? a : oy === "okey" ? botAdi(i) : botAdiK(oy, i); });
      var bas = oy === "okey" ? (S.bas + 1) % 4 : (S.dagitan + 1) % kolt.length;
      var Y = onDagit(oy, kolt, ad, bas, S.elNo + 1, S, v); return { s: JSON.stringify(Y), v: (cur.v || 0) + 1 };
    }, function () {}, false);
    pencere(null);
  }
  function onBekle(v, host) {
    botPlanla(v, host); sayacBaslat();
    var ko = v.koltuk || {}, uyeler = v.uye || {}, satir = "";
    var oturdum = oturuyorMu(v);
    for (var i = 0; i < ON.n; i++) { var u = ko[i], var1 = uyeVar(v, u); satir += '<div class="agm-arks"><b>' + (i + 1) + ". koltuk · " + (var1 ? esc(uyeler[u].ad) + (u === onUid ? " (sen)" : "") + (u === v.kur ? " 👑" : "") : '<span style="color:#9ab">Boş koltuk</span>') + "</b>" + (var1 ? "" : oturdum ? '<button class="agm-btn" data-g="ondavet" style="margin-left:auto;padding:4px 10px">➕ Davet et</button>' : '<button class="agm-btn altin" data-g="onotur" data-k="' + i + '" style="margin-left:auto;padding:6px 16px">🪑 Otur</button>') + "</div>"; }
    var izleyen = Object.keys(uyeler).filter(function (u) { for (var j = 0; j < ON.n; j++) if (ko[j] === u) return false; return true; }).length;
    var html = '<div data-onbekle></div><div class="agm-onb"><div class="agm-onb-sol"><h3>🌍 Online ' + ON_OYUN[ON.oy] + ' · Oda kodu</h3><div class="agm-onkodbuyuk">' + esc(ON.kod) + '</div><div class="agm-ark">' + satir + (izleyen ? '<p class="agm-not">' + izleyen + " kişi henüz oturmadı.</p>" : "") + '<p class="agm-not agm-botsay" data-botsay></p>' + "</div></div>" +
      '<div class="agm-onb-sag">' + (window.ArenaArkadas ? ArenaArkadas.kutu(ON.kod, false) : "") +
      '<p class="agm-not">' + (oturdum ? "Kodu paylaş ya da arkadaşına dokun: davet sesli bildirimle gider. Oyuncu gelmezse boş koltuklara bot oturur." : "Oynamak için boş bir koltukta \"Otur\"a dokun.") + '</p>' +
      '<div class="agm-dugmeler"><button class="agm-btn" data-g="onpaylas">📤 Kodu paylaş</button>' + (host ? '<button class="agm-btn altin" data-g="onbasla">▶ Hemen başlat</button>' : "") + '<button class="agm-btn" data-g="geri">Çık</button></div></div></div>';
    if (ON.bekleHtml === html && kok.querySelector("[data-onbekle]")) return;
    ON.bekleHtml = html; pencere(html);
    onBosKoltuklar(v); botSayacYaz();
    if (window.ArenaArkadas && Object.keys(uyeler).length >= 2) try { ArenaArkadas.odadanEkle(ON.kod, Object.keys(uyeler).length); } catch (_) {}
  }
  /* Bekleme sırasında masadaki koltuk kartları: oturan gerçek oyuncu adı ya da "Boş · ➕ Davet" (görseldeki hazır isimlerin üstüne) */
  function onBosKoltuklar(v) {
    if (!masaEl || ON.oy !== "okey") return;
    masaEl.querySelectorAll(".agm-bekkart").forEach(function (e) { e.remove(); });
    var ko = v.koltuk || {}, K = [null, [[1588, 296, 172, 40], [1588, 338, 172, 32]], [[905, 18, 212, 56], [905, 78, 172, 36]], [[110, 296, 172, 40], [110, 338, 172, 32]]], h = "";
    var ben = 0, oturdum = oturuyorMu(v); for (var z = 0; z < 4; z++) if (ko[z] === onUid) ben = z;
    for (var lp = 1; lp < 4; lp++) {
      var gp = (ben + lp) % 4, u = ko[gp], var1 = uyeVar(v, u);
      h += '<div class="agm-adkapak agm-bekkart" ' + bx(K[lp][0]) + ">" + (var1 ? esc(v.uye[u].ad) : "Boş koltuk") + "</div>";
      h += var1 ? '<div class="agm-adkapak alt agm-bekkart" ' + bx(K[lp][1]) + ">🌐 Online</div>"
        : oturdum ? '<button class="agm-adkapak alt agm-bekkart" data-g="ondavet" style="pointer-events:auto;cursor:pointer;color:#ffe27a" ' + bx(K[lp][1]) + ">➕ Davet</button>"
        : '<button class="agm-adkapak alt agm-bekkart agm-oturbtn" data-g="onotur" data-k="' + gp + '" ' + bx(K[lp][1]) + ">🪑 Otur</button>";
    }
    if (!oturdum && !uyeVar(v, ko[ben])) h += '<button class="agm-adkapak alt agm-bekkart agm-oturbtn" data-g="onotur" data-k="' + ben + '" ' + bx([860, 520, 280, 64]) + ">🪑 Bu koltuğa otur</button>";
    masaEl.insertAdjacentHTML("beforeend", h);
  }
  /* ---------- koltuk ve bot doldurma (sahip 2026-12-18) ----------
     Masada 1 oyuncu: 30 sn kimse gelmezse 3 bot · 2 oyuncu: 10 sn sonra 2 bot · 3 oyuncu: 30 sn sonra 1 bot · 4 oyuncu: hemen başlar.
     Oturan sayısı değişince süre baştan başlar. Süreyi kurucu tutar; oda/<KOD>/bz = { n: oturan, t: bitiş (sunucu saati) }. */
  var BOT_BEKLE = { 1: 15, 2: 10, 3: 30 }; // sahip 2026-12-19: tek oyuncu 15 sn içinde rakip bulamazsa botlar oturur
  function botPlani(n, kol) { kol = kol || 4; if (!(n >= 1)) return null; if (n >= kol) return { sn: 0, bot: 0 }; return { sn: BOT_BEKLE[Math.min(n, 3)] || 30, bot: kol - n }; }
  function oturanSay(v) { var ko = v.koltuk || {}, n = 0; for (var i = 0; i < ON.n; i++) if (uyeVar(v, ko[i])) n++; return n; }
  function oturuyorMu(v) { var ko = v.koltuk || {}; for (var i = 0; i < ON.n; i++) if (ko[i] === onUid) return true; return false; }
  function botKoltuk(kolt, v) { for (var i = 0; i < kolt.length; i++) if (!uyeVar(v, kolt[i])) return i; return null; }
  function botPlanla(v, host) {
    if (!host) return;
    var n = oturanSay(v), pl = botPlani(n, ON.n);
    if (!pl) { clearTimeout(ON.bekT); ON.bekT = null; ON.bekPlan = ""; return; }
    if (!pl.sn) { clearTimeout(ON.bekT); ON.bekT = null; onBasla(); return; }
    var bz = v.bz, t = bz && bz.n === n && typeof bz.t === "number" ? bz.t : 0;
    if (!t) { t = onSimdi() + pl.sn * 1000; ON.ref.child("bz").set({ n: n, t: t }).catch(function () {}); }
    if (ON.bekPlan === n + ":" + t) return;
    ON.bekPlan = n + ":" + t; clearTimeout(ON.bekT);
    var o = ON;
    ON.bekT = setTimeout(function () {
      if (ON !== o || !o.v) return; var v2 = o.v;
      if (v2[o.oy] && v2[o.oy].s) return;
      if (oturanSay(v2) !== n) return;
      onBasla();
    }, Math.max(0, t - onSimdi()));
  }
  function sayacBaslat() { if (ON && !ON.sayacT) ON.sayacT = setInterval(botSayacYaz, 1000); }
  function botSayacYaz() {
    if (!ON || !ON.v) return;
    var el = kok.querySelector("[data-botsay]"); if (!el) return;
    var v = ON.v, n = oturanSay(v), pl = botPlani(n, ON.n), bz = v.bz, metin = "";
    if (pl && pl.sn && bz && bz.n === n && typeof bz.t === "number") {
      var kalan = Math.ceil((bz.t - onSimdi()) / 1000);
      metin = kalan > 0 ? "⏳ Oyuncu gelmezse " + kalan + " sn sonra " + pl.bot + " bot oturur." : "🤖 Botlar oturuyor…";
    } else if (pl && pl.sn) metin = "⏳ Oyuncu gelmezse " + pl.sn + " sn sonra " + pl.bot + " bot oturur.";
    if (el.textContent !== metin) el.textContent = metin;
  }
  function onOtur(k) {
    if (ON && ON.oy === "batak") {
      var o = ON;
      if (o.oturP) return o.oturP;
      o.oturP = batakOtur(o.ref, o.uid, k == null ? null : Number(k), onAdim()).then(function (ok) {
        if (ON === o) { if (ok) { ses("tas"); durum("Masaya oturdun.", true); } else durum("Koltuk dolu. Boş koltuğu seçip tekrar dene.", true); }
        return ok;
      }).catch(function () { if (ON === o) durum("Oturulamadı, tekrar dene.", true); return false; }).finally(function () { o.oturP = null; });
      return o.oturP;
    }
    k = +k;
    if (!ON || !ON.v || !(k >= 0 && k < ON.n)) return;
    var v = ON.v, V = v[ON.oy];
    if (V && V.s) {
      var S = ON.S; if (!ON.izle || !S) return;
      if (uyeVar(v, S.kolt[k])) { durum("Bu koltuk dolu."); return; }
      onHamle({ tip: "koltuk", k: k, uid: onUid, ad: onAdim(), eski: S.kolt[k] }).then(function (ok) { if (ok) ses("tas"); else durum(ON && ON.oy === "poker" ? "Poker'de el bitince oturabilirsin." : "Oturulamadı, tekrar dene."); });
      return;
    }
    if (oturuyorMu(v)) return;
    var ko = v.koltuk || {}, eski = ko[k] || null;
    if (eski && uyeVar(v, eski)) { durum("Bu koltuk dolu."); return; }
    ON.ref.child("koltuk/" + k).transaction(function (c) { return c && c !== eski ? undefined : onUid; })
      .then(function (r) { if (r && r.committed) ses("tas"); else durum("Bu koltuğa başkası oturdu."); })
      .catch(function () { durum("Oturulamadı, tekrar dene."); });
  }
  function sesliAc() {
    var A = window.ArenaSesliSohbet;
    if (!A) { durum("Sesli sohbet bu sürümde yok."); return; }
    pencere(null); A.ac();   // sağdaki sabit 🎙️ ikonuyla aynı: açıksa kapatır, kapalıysa açar
  }
  function onBasla() {
    if (!ON || !ON.v) return;
    if (ON.oy === "batak") {
      var o = ON;
      if (o.baslaP) return o.baslaP;
      o.baslaP = o.ref.once("value").then(function (snap) {
        var cur = snap.val();
        if (!cur || cur.oyun !== "batak" || !uyeVar(cur, o.uid) || (cur.kur !== o.uid && uyeVar(cur, cur.kur)) || (cur.batak && cur.batak.s)) return;
        var ko = cur.koltuk || {}, seen = {}, kolt = [0, 1, 2, 3].map(function (k) { var u = ko[k]; if (!uyeVar(cur, u) || seen[u]) return ""; seen[u] = true; return u; });
        if (!kolt.some(Boolean)) return;
        var ad = kolt.map(function (u, k) { return u ? cur.uye[u].ad : botAdiK("batak", k); });
        return o.ref.child("batak").transaction(function (V) { if (V && V.s) return; return { s: JSON.stringify(onDagit("batak", kolt, ad, 3, 1, null, cur)), v: 1 }; }, undefined, false).then(function (r) { if (r.committed) return o.ref.child("durum").set("oyunda"); });
      }).catch(function (e) { if (ON === o) onHata(e); }).finally(function () { o.baslaP = null; });
      return o.baslaP;
    }
    var v = ON.v, ko = v.koltuk || {};
    var oy = ON.oy, kolt = [], ad;
    for (var i = 0; i < ON.n; i++) kolt.push(uyeVar(v, ko[i]) ? ko[i] : "");
    ad = kolt.map(function (u, i) { return u ? v.uye[u].ad : oy === "okey" ? botAdi(i) : botAdiK(oy, i); });
    ON.ref.child(oy).transaction(function (cur) { if (cur && cur.s) return; return { s: JSON.stringify(onDagit(oy, kolt, ad, oy === "batak" ? 3 : 0, 1, null, v)), v: 1 }; }, function (err) { if (err) onHata(err); else ON && ON.ref.update({ durum: "oyunda" }).catch(function () {}); }, false);
  }
  /* sohbet */
  var HIZLI = window.ArenaHazirMesaj ? window.ArenaHazirMesaj.MASA : ["Selam 👋", "Bol şans!", "Güzel hamle 👏", "Hadi sıra sende ⏳", "Okey nerede? 😄", "Teşekkürler 🙏"];
  /* yalnızca hazır mesajlar (Play kullanıcı içeriği kuralı); serbest yazı kapalı, eski sürümlerden gelen serbest metin gösterilmez */
  function hazirMi(m) { return window.ArenaHazirMesaj ? window.ArenaHazirMesaj.gecerli(m) : HIZLI.indexOf(String(m || "").trim()) >= 0; }
  function sohbet() {
    if (!ON) { durum("Sohbet online masalarda açılır: Ayarlar → Online masa kur."); return; }
    pencere("<h3>💬 Sohbet</h3><div class=\"agm-dugmeler\" style=\"flex-wrap:wrap\">" + HIZLI.map(function (m, i) { return '<button class="agm-btn" data-g="onmsg" data-i="' + i + '">' + m + "</button>"; }).join("") + '</div><div class="agm-dugmeler"><button class="agm-btn" data-g="pkapat">Kapat</button></div>');
  }
  function mesajGonder(m) { m = String(m || "").trim().slice(0, 120); if (!m || !ON || !hazirMi(m)) return; ON.ref.child("msg").push({ u: onUid, ad: onAdim(), m: m, t: firebase.database.ServerValue.TIMESTAMP }).catch(function () { durum("Mesaj gönderilemedi."); }); pencere(null); }
  function mesajGeldi(m) { if (!g || !g.online || !ON.S || !hazirMi(m && m.m)) return; var gp = ON.S.kolt.indexOf(m.u); balon(gp >= 0 ? lok(gp) : 0, (gp < 0 ? (m.ad || "İzleyici") + ": " : "") + String(m.m || "").slice(0, 60)); if (m.u !== onUid) ses("tas"); }
  function kodGir() { pencere('<h3>🔑 Kodla katıl</h3><p class="agm-not">Arkadaşının verdiği 5 karakterli oda kodunu yaz.</p><div class="agm-dugmeler"><input class="agm-inp" id="agmKod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KOD"><button class="agm-btn altin" data-g="onkatil">Katıl</button></div><div class="agm-dugmeler"><button class="agm-btn" data-g="pkapat">Vazgeç</button></div>'); setTimeout(function () { var i = kok.querySelector("#agmKod"); if (i) i.focus(); }, 60); }
  function onTik(a, b) {
    if (a === "onkur") { onlineKur(true, g && ON_OYUN[g.tur] ? g.tur : "okey"); return true; }
    if (a === "onkodgir") { kodGir(); return true; }
    if (a === "onkatil") { var i = kok.querySelector("#agmKod"); onlineKatil(i && i.value); return true; }
    if (a === "onbasla") { onBasla(); return true; }
    if (a === "onotur") { onOtur(b.dataset.k); return true; }
    if (a === "onsesli") { sesliAc(); return true; }
    if (a === "onsonraki") { onSonraki(); return true; }
    if (a === "ondavet") {
      var ak = kok.querySelector(".agm-kutu .ark-kutu");
      if (ak && ak.querySelector(".ark-liste [data-ark]")) { try { ak.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_) {} ak.classList.add("ark-vurgu"); setTimeout(function () { ak.classList.remove("ark-vurgu"); }, 1500); durum("Davet etmek için arkadaşına dokun (sesli bildirim gider) ya da kodu paylaş.", true); }
      else if (ON && window.ArenaArkadas) ArenaArkadas.paylas(ON.kod, ON_OYUN[ON.oy]);
      else if (ON) durum("Oda kodu: " + ON.kod, true);
      return true;
    }
    if (a === "onpaylas") { if (ON && window.ArenaArkadas) ArenaArkadas.paylas(ON.kod, ON_OYUN[ON.oy]); else if (ON) durum("Oda kodu: " + ON.kod, true); return true; }
    if (a === "sohbet") { sohbet(); return true; }
    if (a === "onmsg") { mesajGonder(HIZLI[+b.dataset.i]); return true; }
    return false;
  }
  /* yerel eylemlerin online karşılıkları */
  function onCek(kaynak, yuva) { if (ON.izle) return; ON.yuva = yuva; onHamle({ tip: "cek", k: ON.seat, y: kaynak === "yigin" }); }
  function onAt(id) { if (ON.izle) return; g.secili = null; onHamle({ tip: "at", k: ON.seat, id: id, zaman: onSimdi() }).then(function (ok) { if (!ok) durum("Taş atılamadı, tekrar dene."); }); }
  function onBitir(id) {
    if (ON.izle) return;
    var el = el0(); if (el.length !== 15) { durum("Bitirmek için önce taş çekmelisin."); return; }
    if (!C.okeyBitti(el.filter(function (x) { return x.id !== id; }), g.okey)) { durum("Henüz bitmedi: kalan 14 taşın tamamı seri/grup ya da 7 çift olmalı."); sallama(id); return; }
    onHamle({ tip: "bitir", k: ON.seat, id: id });
  }

  window.ArenaMasaOyunlari = {
    ac: function (id) { if (OYUNLAR.indexOf(id) >= 0) return ac2(id); return ESKI.ac(id); },
    lobby: function () { if (acik()) kapat(); return ESKI.lobby(); },
    close: function () { if (acik()) kapat(); return ESKI.close(); }
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('#arena-table-modal [data-at="start"],#arena-table-modal [data-at="random"]');
    if (!b) return;
    var id = b.dataset.at === "random" ? OYUNLAR[Math.floor(Math.random() * OYUNLAR.length)] : b.dataset.game;
    if (OYUNLAR.indexOf(id) < 0) return;
    e.preventDefault(); e.stopImmediatePropagation(); ac2(id);
  }, true);
  window.ArenaGercekMasa = { _botPlani: botPlani, _batak: { uygula: batakUygula, dagit: batakDagit, otoAcik: otoAcik, otoDegistir: otoDegistir, otoKontrol: otoKontrol }, _poker: { uygula: pokerUygula, dagit: pokerDagit }, onlineKur: onlineKur, onlineKatil: onlineKatil, online: function () { return ON ? { kod: ON.kod, seat: ON.izle ? -1 : ON.seat } : null; }, _uygula: uygula, _dagit: dagit, ac: ac2, kapat: kapat, durum: function () { return g; } };
})();
