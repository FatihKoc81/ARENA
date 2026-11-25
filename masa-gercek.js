/* masa-gercek.js — ARENA'nın gerçek masa deneyimi: Okey, 101 ve Batak (botlara karşı, çevrimdışı).
   - Okey: 106 taş, gösterge/okey/sahte okey, her oyuncunun kendi atılan yığını (köşelerde), soldakinin taşını alma,
     ortaya atarak bitirme (seri/grup ya da 7 çift), 2×13 ahşap ıstaka, sürükle-bırak, seri/çift diz.
   - 101: 21 taş (başlayana 22), ıstakada dizdiğin perlerle en az 101 puan ya da 5 çiftle açma, açtıktan sonra
     masadaki perlere işleme, yerden alınan taşı kullanma zorunluluğu, el sonu cezaları ve toplam puan tablosu.
   - Batak: sırayla artırılan ihale, koz seçimi, renge uyma / yükseltme / koz çakma zorunluluğu, koz kırılmadan
     kozla başlanmaz; kartlar masaya uçar, eli alan oyuncuya toplanır; el ve toplam puanlar.
   Sıra saat yönünün tersine: Sen (alt) → Sağ → Üst → Sol. Lobi ve Poker masa.js'de kalır. */
(function () {
  "use strict";
  if (window.ArenaGercekMasa) return;
  var ESKI = window.ArenaMasaOyunlari, C = window.ArenaTasCozucu;
  if (!ESKI || !C) { console.warn("ARENA gerçek masa: masa.js veya çözücü yok"); return; }
  var OYUNLAR = ["okey", "yuzbir", "batak"];
  var RENK = C.RENK, RENK_AD = { red: "Kırmızı", blue: "Mavi", black: "Siyah", yellow: "Sarı", joker: "Sahte okey" };
  var ISIM = ["Sen", "Mert", "Ayşe", "Kaan"], YER = ["alt", "sag", "ust", "sol"];
  var SURE = 30; // oyuncu hamle süresi (sn)

  function karistir(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function bekle(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- ses: kısa sentez tıkırtılar (ayarlarda efekt kapalıysa sessiz) ---------- */
  var ac = null;
  function ses(tur) {
    try {
      if (window.Arena3D && window.Arena3D.settings && window.Arena3D.settings().sfxOn === false) return;
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      var t = ac.currentTime, uz = tur === "kart" ? 0.07 : 0.045;
      var buf = ac.createBuffer(1, Math.floor(ac.sampleRate * uz), ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, tur === "kart" ? 2 : 4);
      var src = ac.createBufferSource(); src.buffer = buf;
      var f = ac.createBiquadFilter(); f.type = tur === "kart" ? "highpass" : "bandpass"; f.frequency.value = tur === "kart" ? 2500 : (tur === "kazan" ? 900 : 1700); f.Q.value = 1.2;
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

  /* ---------- yön kilidi (masa.js ile aynı yol) ---------- */
  function yonEklenti() { try { var Cp = window.Capacitor; if (!Cp) return null; var p = Cp.Plugins && Cp.Plugins.ScreenOrientation; if (!p && typeof Cp.registerPlugin === "function") p = Cp.registerPlugin("ScreenOrientation"); return p || null; } catch (_) { return null; } }
  function yatayKilitle() { var p = yonEklenti(); try { if (p && p.lock) { p.lock({ orientation: "landscape" }).catch(function () {}); return; } } catch (_) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {}); } catch (_) {} }
  function kilidiAc() { var p = yonEklenti(); try { if (p && p.unlock) p.unlock().catch(function () {}); else if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {} }

  /* ---------- sahne ---------- */
  var kok = null, sahne = null, masaEl = null, ucus = null, g = null, nesil = 0, cevir = false, W = 0, H = 0;
  function kur() {
    if (kok) return;
    stil();
    kok = document.createElement("section"); kok.id = "agm"; kok.hidden = true;
    kok.innerHTML = '<div class="agm-sahne"><header class="agm-ust"><button class="agm-ikon" data-g="geri" aria-label="Masalara dön">←</button><div class="agm-baslik"><b id="agmAd">OKEY</b><small id="agmAlt">BOTLARA KARŞI</small></div><div class="agm-durum" id="agmDurum" role="status"></div><button class="agm-ikon" data-g="tablo" aria-label="Puan tablosu">☰</button><button class="agm-ikon" data-g="kapat" aria-label="Kapat">✕</button></header><div class="agm-masa" id="agmMasa"></div><div class="agm-ucus" aria-hidden="true"></div><div class="agm-pencere" id="agmPencere" hidden></div></div>';
    document.body.appendChild(kok);
    sahne = kok.querySelector(".agm-sahne"); masaEl = kok.querySelector("#agmMasa"); ucus = kok.querySelector(".agm-ucus");
    kok.addEventListener("click", tikla);
    kok.addEventListener("pointerdown", basla, { passive: false });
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
    kok.classList.toggle("agm-dik", cevir);
    if (g && g.tur !== "batak") {
      var kol = g.kol, yan = Math.max(112, W * 0.135);
      var tw = Math.floor(Math.min((W - 2 * yan) / kol - 3, (H - 44) * 0.16, 64));
      sahne.style.setProperty("--tw", tw + "px"); sahne.style.setProperty("--th", Math.round(tw * 1.36) + "px");
      sahne.style.setProperty("--kol", kol);
      sahne.style.setProperty("--rw", (kol * (tw + 3) + 15) + "px");
    }
    if (g && g.tur === "batak") {
      var cw = Math.floor(Math.min(W / 14, (H - 44) * 0.2, 78));
      sahne.style.setProperty("--cw", cw + "px"); sahne.style.setProperty("--ch", Math.round(cw * 1.42) + "px");
    }
  }
  /* sahne içi koordinat (dikey ekranda sahne 90° döndürülür) */
  function yr(el) {
    var r = el.getBoundingClientRect();
    if (!cevir) return { x: r.left, y: r.top, w: r.width, h: r.height };
    return { x: r.top, y: H - r.left - r.width, w: r.height, h: r.width };
  }
  function nokta(e) { return cevir ? { x: e.clientY, y: H - e.clientX } : { x: e.clientX, y: e.clientY }; }
  function durum(m) { var d = kok && kok.querySelector("#agmDurum"); if (d) d.textContent = m || ""; }

  /* uçan kopya: kaynaktan hedefe kısa yay */
  function uc(html, from, to, sure, sinif) {
    return new Promise(function (bitti) {
      if (!from || !to) { bitti(); return; }
      var el = document.createElement("div"); el.className = "agm-ucan " + (sinif || ""); el.innerHTML = html;
      el.style.width = to.w + "px"; el.style.height = to.h + "px";
      ucus.appendChild(el);
      var sx = from.x + from.w / 2 - to.w / 2, sy = from.y + from.h / 2 - to.h / 2, s0 = Math.max(0.35, Math.min(1.4, from.w / to.w));
      var dx = to.x, dy = to.y, tepe = Math.min(sy, dy) - Math.max(18, Math.abs(dx - sx) * 0.12);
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

  /* ---------- açma / kapama ---------- */
  function ac2(tur) {
    kur(); nesil++;
    var eskiKok = document.getElementById("arena-table-modal"); if (eskiKok) { eskiKok.hidden = true; eskiKok.setAttribute("hidden", ""); }
    kok.hidden = false; yatayKilitle();
    kok.className = tur === "batak" ? "agm-batak" : "agm-mtas" + (tur === "yuzbir" ? " agm-yb" : "");
    try { history.pushState({ agm: tur }, "", location.pathname + location.search + "#masa-" + tur); } catch (_) {}
    if (tur === "batak") batakBasla(true); else tasBasla(tur, true);
  }
  function kapat() {
    if (!kok) return;
    nesil++; var tur = g && g.tur; g = null; kok.hidden = true; kilidiAc(); pencere(null);
    try { window.dispatchEvent(new CustomEvent("arena:game-close", { detail: { id: tur } })); } catch (_) {}
  }
  function lobiyeDon() { nesil++; g = null; if (kok) kok.hidden = true; pencere(null); try { ESKI.lobby(); } catch (_) { kapat(); } }
  function tikla(e) {
    var b = e.target.closest("[data-g]"); if (!b || !kok.contains(b)) return;
    var a = b.dataset.g;
    if (a === "kapat") { kapat(); try { ESKI.close(); } catch (_) {} return; }
    if (a === "geri") { lobiyeDon(); return; }
    if (a === "tablo") { tablo(); return; }
    if (a === "pkapat") { pencere(null); return; }
    if (a === "yeniel") { pencere(null); if (g && g.tur === "batak") batakBasla(false); else if (g) tasBasla(g.tur, false); return; }
    if (a === "yenioyun") { pencere(null); if (g && g.tur === "batak") batakBasla(true); else if (g) tasBasla(g.tur, true); return; }
    if (!g) return;
    if (g.tur === "batak") batakTik(a, b); else tasTik(a, b);
  }
  function pencere(html) {
    var p = kok && kok.querySelector("#agmPencere"); if (!p) return;
    if (!html) { p.hidden = true; p.innerHTML = ""; return; }
    p.innerHTML = '<div class="agm-kutu">' + html + "</div>"; p.hidden = false;
  }
  function tablo() {
    if (!g) return;
    var sat = g.toplam.map(function (t, p) { return "<tr" + (p === 0 ? ' class="ben"' : "") + "><td>" + ISIM[p] + "</td><td>" + (g.sonEl ? g.sonEl[p] : "—") + "</td><td><b>" + t + "</b></td></tr>"; }).join("");
    var not = g.tur === "yuzbir" ? "101'de düşük puan iyidir: bitiren −101, açamayan +202 ceza alır." : g.tur === "batak" ? "İhaleyi tutturan aldığı el kadar artı, tutturamayan ihalesi kadar eksi alır." : "Eli bitiren +1 galibiyet; okey atarak bitirirse +2.";
    pencere("<h3>Puan Tablosu · " + g.elNo + ". el</h3><table class=\"agm-tablo\"><tr><th>Oyuncu</th><th>Son el</th><th>Toplam</th></tr>" + sat + "</table><p class=\"agm-not\">" + not + "</p><div class=\"agm-dugmeler\"><button class=\"agm-btn\" data-g=\"pkapat\">Kapat</button></div>");
  }

  /* ---------- süre halkası ---------- */
  var sayac = null, sure = null;
  function sureBaslat(p, sn, bitince) {
    sureDurdur();
    sure = { p: p, bas: Date.now(), sn: sn };
    halkaUygula();
    var n = nesil;
    if (bitince) sayac = setTimeout(function () { if (n === nesil) { sure = null; bitince(); } }, sn * 1000);
  }
  function sureDurdur() { if (sayac) { clearTimeout(sayac); sayac = null; } sure = null; }
  /* her çizimden sonra halkayı kalan süreye göre yeniden kur */
  function halkaUygula() {
    if (!sure || !masaEl) return;
    var halka = q('[data-koltuk="' + sure.p + '"] .agm-halka circle'); if (!halka) return;
    var gecen = (Date.now() - sure.bas) / 1000, kalan = Math.max(0, sure.sn - gecen);
    halka.style.transition = "none"; halka.style.strokeDashoffset = String(157 * Math.min(1, gecen / sure.sn));
    halka.style.stroke = kalan < 6 && sure.sn > 5 ? "#ff6b5b" : "";
    halka.getBoundingClientRect();
    halka.style.transition = "stroke-dashoffset " + kalan + "s linear"; halka.style.strokeDashoffset = "157";
  }
  function koltukHtml(p, ek) {
    var bot = p !== 0;
    return '<div class="agm-koltuk k-' + YER[p] + (g.sira === p ? " sira" : "") + '" data-koltuk="' + p + '"><div class="agm-av"><svg class="agm-halka" viewBox="0 0 54 54"><circle cx="27" cy="27" r="25"/></svg><span>' + (bot ? ["", "🧔", "👩", "👨‍🦱"][p] : "🙂") + '</span></div><div class="agm-ad"><b>' + ISIM[p] + "</b>" + (ek || "") + "</div></div>";
  }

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
    var taban = tur === "okey" ? 14 : 21, kol = tur === "okey" ? 13 : 15;
    var basla = eski ? (eski.baslayan + 1) % 4 : 0;
    var eller = [0, 1, 2, 3].map(function (p) { return d.splice(0, taban + (p === basla ? 1 : 0)); });
    g = {
      tur: tur, kol: kol, d: d, gosterge: gosterge, okey: okey, eller: eller, atilan: [[], [], [], []], sira: basla, baslayan: basla,
      cekti: true, ilkTur: true, raf: new Array(kol * 2).fill(null), secili: null, bitti: false,
      acti: [false, false, false, false], ciftActi: [false, false, false, false], perler: [], yerdenAlinan: null,
      toplam: eski ? eski.toplam : [0, 0, 0, 0], elNo: eski ? eski.elNo + 1 : 1, sonEl: null
    };
    /* ıstakaya diz: başlangıçta seri diz */
    rafaKoy(eller[0]); diz("seri", true);
    olcu();
    kok.querySelector("#agmAd").textContent = tur === "okey" ? "OKEY" : "101 OKEY";
    kok.querySelector("#agmAlt").textContent = g.elNo + ". EL · BOTLARA KARŞI";
    tasCiz();
    durum(basla === 0 ? "Sen başlıyorsun: " + eller[0].length + " taşın var. Bir taşı sağdaki yığına at." : ISIM[basla] + " başlıyor…");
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
  /* Seri diz / çift diz: perleri aralarında boşluk bırakarak ıstakaya yerleştirir. */
  function diz(tur, sessiz) {
    var el = el0(), gruplar = [];
    if (tur === "cift") {
      var r = C.ciftler(el, g.okey); gruplar = r.pairs.slice(); gruplar.push(r.left.slice().sort(sirala));
    } else {
      var rs = C.coz(el, g.okey, g.tur === "yuzbir" && !g.acti[0] ? "points" : "cover");
      gruplar = rs.sets.map(function (s, i) { return sirali(s, rs.values[i]); });
      gruplar.sort(function (a, b) { return b.length - a.length; });
      gruplar.push(rs.left.slice().sort(sirala));
    }
    var raf = new Array(g.kol * 2).fill(null), k = g.kol, pos = 0, sigmadi = false;
    gruplar.forEach(function (gr, gi) {
      if (!gr.length) return;
      var sonGrup = gi === gruplar.length - 1;
      var satirSonu = pos < k ? k : 2 * k;
      if (!sonGrup && pos + gr.length > satirSonu && pos < k) pos = k;
      gr.forEach(function (t) { while (pos < raf.length && raf[pos]) pos++; if (pos < raf.length) raf[pos++] = t; else sigmadi = true; });
      if (!sonGrup) pos++;
    });
    if (sigmadi || raf.filter(Boolean).length !== el.length) { rafaKoy(el.slice().sort(sirala)); }
    else g.raf = raf;
    g.secili = null;
    if (!sessiz) { tasCiz(); ses("tas"); durum(tur === "cift" ? "Çiftler yan yana dizildi." : "Taşlar seri ve gruplara göre dizildi."); }
  }
  function sirali(set, degerler) {
    var v = C.gecerli(set, g.okey);
    return v ? v.sira : set;
  }
  function sirala(a, b) { var o = { red: 0, blue: 1, black: 2, yellow: 3, joker: 4 }; return (o[a.c] - o[b.c]) || (a.n - b.n); }
  function oncekiOyuncu(p) { return (p + 3) % 4; }
  function yigUst(p) { var a = g.atilan[p]; return a[a.length - 1] || null; }

  function tasCiz() {
    if (!g) return;
    var yuzbir = g.tur === "yuzbir", benimSira = g.sira === 0 && !g.bitti;
    var h = "";
    [1, 2, 3].forEach(function (p) { h += koltukHtml(p, "<small>" + g.eller[p].length + " taş" + (yuzbir ? (g.acti[p] ? " · açtı" : "") + " · " + g.toplam[p] + " puan" : "") + "</small>"); });
    h += koltukHtml(0, "<small>" + (yuzbir ? (g.acti[0] ? "Açtın · " : "") + g.toplam[0] + " puan" : "Galibiyet " + g.toplam[0]) + "</small>");
    /* atılan yığınları (köşeler) */
    [0, 1, 2, 3].forEach(function (p) {
      var ust = yigUst(p), alinabilir = benimSira && !g.cekti && p === 3 && ust;
      h += '<div class="agm-yigin y-' + p + (alinabilir ? " aktif" : "") + '" data-yigin="' + p + '"' + (alinabilir ? ' data-g="al"' : "") + ' aria-label="' + ISIM[p] + " attığı taşlar" + '">' +
        (g.atilan[p].length > 1 ? '<span class="agm-alt-tas"></span>' : "") + (ust ? tasHtml(ust) : '<span class="agm-tas-bos"></span>') + "</div>";
    });
    /* orta: deste + gösterge */
    var cekebilir = benimSira && !g.cekti;
    h += '<div class="agm-orta' + (yuzbir ? " yb" : "") + '"><div class="agm-deste' + (cekebilir ? " aktif" : "") + '" data-g="cek" aria-label="Ortadan taş çek"><span class="agm-arka"></span><span class="agm-arka"></span><span class="agm-arka"></span><em>' + g.d.length + "</em></div>" +
      '<div class="agm-gosterge"><span class="agm-gtas">' + tasHtml(g.gosterge) + "</span><small>Gösterge</small></div>" +
      (g.tur === "okey" ? '<div class="agm-bitir' + (benimSira && g.cekti && el0().length === 15 ? " aktif" : "") + '" data-g="bitir" data-hedef="bitir">ORTAYA AT<br>BİTİR</div>' : "") + "</div>";
    /* 101: masadaki perler */
    if (yuzbir) {
      var satirlar = [0, 1, 2, 3].map(function (p) {
        var ps = g.perler.map(function (pr, i) { return { pr: pr, i: i }; }).filter(function (x) { return x.pr.sahip === p; });
        if (!ps.length) return "";
        return '<div class="agm-persatir"><em>' + ISIM[p] + "</em>" + ps.map(function (x) { return '<div class="agm-per" data-per="' + x.i + '" data-g="isle" data-hedef="per">' + x.pr.taslar.map(function (t) { return tasHtml(t, "kucuk"); }).join("") + "</div>"; }).join("") + "</div>";
      }).join("");
      h += '<div class="agm-perler">' + (satirlar || '<div class="agm-bosper">Henüz kimse açmadı · Açmak için en az 101 puanlık per ya da 5 çift gerekir</div>') + "</div>";
    }
    /* ıstaka */
    h += '<div class="agm-istaka"><div class="agm-raf">' + g.raf.map(function (t, i) {
      return '<span class="agm-yuva" data-yuva="' + i + '">' + (t ? '<span class="agm-rt" data-id="' + t.id + '">' + tasHtml(t, g.secili === t.id ? "secili" : "") + "</span>" : "") + "</span>";
    }).join("") + "</div></div>";
    /* düğmeler */
    var dg = '<button class="agm-btn kucuk" data-g="seri">123 Seri diz</button><button class="agm-btn kucuk" data-g="cift">55 Çift diz</button>';
    if (yuzbir && benimSira && g.cekti) dg += '<button class="agm-btn altin" data-g="ac">' + (g.acti[0] ? "Per aç" : "El aç") + "</button>";
    if (yuzbir && benimSira && g.yerdenAlinan) dg += '<button class="agm-btn kucuk" data-g="gerikoy">Taşı geri koy</button>';
    h += '<div class="agm-eylem">' + dg + "</div>";
    masaEl.innerHTML = h;
    halkaUygula();
  }
  /* --- oyuncu etkileşimi --- */
  function tasTik(a, b) {
    if (g.bitti) return;
    if (a === "seri" || a === "cift") { diz(a); return; }
    var benim = g.sira === 0;
    if (a === "cek" && benim && !g.cekti) { cek("deste"); return; }
    if (a === "al" && benim && !g.cekti) { cek("yigin"); return; }
    if (a === "bitir" && benim) { if (g.secili) bitirDene(g.secili); else durum("Bitirmek için bir taş seç ya da taşı ortaya sürükle."); return; }
    if (a === "ac" && benim) { perAc(); return; }
    if (a === "gerikoy" && benim) { geriKoy(); return; }
    if (a === "isle" && benim && g.secili) { isle(g.secili, +b.dataset.per); return; }
  }
  var tasBekleyen = null;
  function cek(kaynak, yuva) {
    var t, fromEl;
    if (kaynak === "yigin") { t = g.atilan[3].pop(); fromEl = q('[data-yigin="3"]'); if (!t) return; if (g.tur === "yuzbir") g.yerdenAlinan = t.id; }
    else { t = g.d.pop(); fromEl = q(".agm-deste"); if (!t) return; }
    var from = fromEl ? yr(fromEl) : null;
    var i = bosYuva(yuva); if (i < 0) return;
    g.raf[i] = t; g.cekti = true; g.secili = null;
    tasCiz();
    var hedef = q('[data-id="' + t.id + '"]');
    if (hedef) { hedef.style.visibility = "hidden"; uc(tasHtml(t), from, yr(hedef), 380).then(function () { hedef.style.visibility = ""; ses("tas"); }); }
    durum(g.tur === "yuzbir" && kaynak === "yigin" ? "Yerden aldığın taşla açmalı ya da işlemelisin. Sonra bir taş at." : "Taşını çektin. Şimdi bir taşı sağdaki yığına at" + (g.tur === "okey" ? " ya da ortaya atarak bitir." : "."));
  }
  function geriKoy() {
    if (!g.yerdenAlinan) return;
    var i = g.raf.findIndex(function (t) { return t && t.id === g.yerdenAlinan; });
    if (i < 0) { g.yerdenAlinan = null; return; }
    g.atilan[3].push(g.raf[i]); g.raf[i] = null; g.yerdenAlinan = null; g.cekti = false; tasCiz(); durum("Taş geri kondu. Ortadan çekebilirsin.");
  }
  function at(id) {
    if (g.sira !== 0 || !g.cekti || g.bitti) return;
    var i = g.raf.findIndex(function (t) { return t && t.id === id; }); if (i < 0) return;
    if (g.tur === "yuzbir" && g.yerdenAlinan) {
      if (g.yerdenAlinan === id) { durum("Yerden aldığın taşı geri atamazsın. Kullan ya da 'Taşı geri koy'."); return; }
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
  function sallama(id) { var el = q('[data-id="' + id + '"]'); if (el && el.animate) el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "translateX(0)" }], { duration: 260 }); }

  /* 101: ıstakadaki gruplardan açma / per ekleme */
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
    var kalanSayisi = el0().length;
    if (!g.acti[0]) {
      if (ciftler.length >= 5 && ciftler.length * 2 >= perler.reduce(function (s, v) { return s + v.sira.length; }, 0)) { koy(ciftler.map(function (c) { return { sira: c, cift: true }; }), true); return; }
      if (puan < 101) { durum(perler.length ? "Dizdiğin perlerin toplamı " + puan + ". Açmak için 101 gerekir (ya da 5 çift)." : "Açmak için ıstakada perleri aralarında boşluk bırakarak diz. '123 Seri diz' yardımcı olur."); return; }
      koy(perler, false); return;
    }
    if (g.ciftActi[0]) { if (!ciftler.length) { durum("Çiftle açtın: yalnızca çift ekleyebilirsin."); return; } koy(ciftler.map(function (c) { return { sira: c, cift: true }; }), true); return; }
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
      tasCiz();
      ucusPerlere(tumu, kaynaklar);
      durum(ilk ? (cift ? liste.length + " çiftle elini açtın!" : liste.reduce(function (s, v) { return s + v.puan; }, 0) + " puanla elini açtın!") + " Şimdi bir taş at." : "Per eklendi.");
      ses("kazan");
      if (el0().length === 0) elBitti(0, false);
    }
  }
  function ucusPerlere(tumu, kaynaklar) {
    var hedefler = Array.from(masaEl.querySelectorAll(".agm-per .agm-tas"));
    tumu.forEach(function (t, k) {
      var hedef = hedefler.find(function (h) { return h.parentNode && h.closest(".agm-per") && h.dataset.uc !== "1" && h.getAttribute("aria-label") === (t.c === "joker" ? "Sahte okey" : t.n + " " + RENK_AD[t.c]); });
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
  /* süre dolunca: çek + en işe yaramaz taşı at */
  function otomatikOyna() {
    if (!g || g.sira !== 0 || g.bitti) return;
    if (!g.cekti) cek("deste");
    setTimeout(function () {
      if (!g || g.sira !== 0) return;
      if (g.yerdenAlinan) geriKoy();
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
  /* --- oyun döngüsü --- */
  async function tasDongu(n) {
    while (g && n === nesil && !g.bitti) {
      if (g.d.length === 0) { elBitti(-1, false); return; }
      var p = g.sira;
      if (p === 0 || p === -1) {
        g.sira = 0;
        if (!g.ilkTur || g.baslayan !== 0) g.cekti = false;
        g.ilkTur = false;
        tasCiz(); sureBaslat(0, SURE, otomatikOyna);
        if (!g.cekti) durum(yigUst(3) ? "Sıra sende: ortadan çek ya da " + ISIM[3] + "'ın attığı taşı al." : "Sıra sende: ortadan taş çek.");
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
  async function botTas(p, n) {
    tasCiz(); sureBaslat(p, 1.6);
    await bekle(650 + Math.random() * 500); if (!g || n !== nesil) return;
    var el = g.eller[p], mod = g.tur === "yuzbir" ? "points" : "cover";
    var ilk = g.ilkTur && g.baslayan === p;
    if (!ilk) {
      var onc = oncekiOyuncu(p), ust = yigUst(onc), al = false;
      if (ust) {
        if (g.tur === "okey") { var simdi = C.puanla(el, g.okey, mod), sonra = enIyiSonra(el.concat([ust]), mod); al = sonra > simdi + 6; }
        else if (g.acti[p]) al = isleyebilir(ust, p) || C.coz(el.concat([ust]), g.okey, "cover").sets.some(function (s) { return s.indexOf(ust) >= 0; });
        else al = C.coz(el.concat([ust]), g.okey, "points").score >= 101 && C.coz(el, g.okey, "points").score < 101;
      }
      var fromEl = al ? q('[data-yigin="' + onc + '"]') : q(".agm-deste"), from = fromEl ? yr(fromEl) : null;
      var t = al ? g.atilan[onc].pop() : g.d.pop();
      if (!t) { elBitti(-1, false); return; }
      el.push(t); tasCiz();
      var hedef = q('[data-koltuk="' + p + '"] .agm-av');
      await uc(al ? tasHtml(t) : '<span class="agm-arka tek"></span>', from, hedef ? yr(hedef) : null, 420); ses("tas");
      if (al) durum(ISIM[p] + " " + (onc === 0 ? "senin attığın" : ["", "Mert'in", "Ayşe'nin", "Kaan'ın"][onc] + " attığı") + " taşı aldı.");
      await bekle(350 + Math.random() * 350); if (!g || n !== nesil) return;
    }
    /* okey: bitirebilir mi? */
    if (g.tur === "okey") {
      for (var i = 0; i < el.length; i++) {
        var kalan = el.filter(function (_, k) { return k !== i; }), s = C.okeyBitti(kalan, g.okey);
        if (s) {
          var bt = el.splice(i, 1)[0], av = q('[data-koltuk="' + p + '"] .agm-av');
          await uc(tasHtml(bt), av ? yr(av) : null, yr(q(".agm-deste")), 420);
          elBitti(p, bt.c === g.okey.c && bt.n === g.okey.n, s); return;
        }
      }
    } else {
      /* 101: aç / per ekle / işle */
      var degisti = false;
      if (!g.acti[p]) {
        var rp = C.coz(el, g.okey, "points"), rc = C.ciftler(el, g.okey);
        if (rp.score >= 101) { perKoy(p, rp.sets); g.acti[p] = true; degisti = true; durum(ISIM[p] + " " + rp.score + " puanla elini açtı!"); }
        else if (rc.pairs.length >= 6) { rc.pairs.forEach(function (c) { g.perler.push({ sahip: p, taslar: c, cift: true }); c.forEach(function (t) { el.splice(el.indexOf(t), 1); }); }); g.acti[p] = true; g.ciftActi[p] = true; degisti = true; durum(ISIM[p] + " çiftle açtı!"); }
      } else {
        if (!g.ciftActi[p]) { var rr = C.coz(el, g.okey, "cover"); if (rr.sets.length) { perKoy(p, rr.sets); degisti = true; } }
        else { var cc = C.ciftler(el, g.okey); cc.pairs.forEach(function (c) { g.perler.push({ sahip: p, taslar: c, cift: true }); c.forEach(function (t) { el.splice(el.indexOf(t), 1); }); degisti = cc.pairs.length > 0; }); }
      }
      if (g.acti[p]) {
        var bulundu = true;
        while (bulundu && el.length > 1) {
          bulundu = false;
          for (var j = 0; j < el.length && !bulundu; j++) {
            for (var k = 0; k < g.perler.length; k++) {
              var pr = g.perler[k]; if (pr.cift) continue;
              var v = C.gecerli(pr.taslar.concat([el[j]]), g.okey);
              if (v) { pr.taslar = v.sira; el.splice(j, 1); bulundu = true; degisti = true; break; }
            }
          }
        }
      }
      if (degisti) { tasCiz(); ses("tas"); await bekle(700); if (!g || n !== nesil) return; }
      if (el.length === 0) { elBitti(p, false); return; }
    }
    /* taş at */
    var at = enKotu(el, mod);
    el.splice(el.indexOf(at), 1); g.atilan[p].push(at);
    var avEl = q('[data-koltuk="' + p + '"] .agm-av'), from2 = avEl ? yr(avEl) : null;
    tasCiz();
    var hed = q('[data-yigin="' + p + '"] .agm-tas');
    if (hed) { hed.style.visibility = "hidden"; await uc(tasHtml(at), from2, yr(hed), 380); if (hed.isConnected) hed.style.visibility = ""; }
    ses("tas");
    if (g.tur === "yuzbir" && el.length === 0) { elBitti(p, false); return; }
  }
  function perKoy(p, sets) { var el = g.eller[p]; sets.forEach(function (s) { var v = C.gecerli(s, g.okey); g.perler.push({ sahip: p, taslar: v ? v.sira : s, cift: false }); s.forEach(function (t) { var i = el.indexOf(t); if (i >= 0) el.splice(i, 1); }); }); }
  function isleyebilir(t, p) { return g.perler.some(function (pr) { return !pr.cift && C.gecerli(pr.taslar.concat([t]), g.okey); }); }
  function enIyiSonra(el, mod) { var m = -Infinity; el.forEach(function (t) { m = Math.max(m, C.puanla(el.filter(function (x) { return x !== t; }), g.okey, mod)); }); return m; }
  function tasDeger(t) { if (t.c === "joker") return g.okey.n; if (t.c === g.okey.c && t.n === g.okey.n) return 101; return t.n; }
  function elBitti(kazanan, okeyAtti, sekil) {
    if (!g || g.bitti) return;
    g.bitti = true; sureDurdur(); tasBekleyen = null;
    var son = [0, 0, 0, 0], baslik, alt = "";
    var eller = [el0(), g.eller[1], g.eller[2], g.eller[3]];
    if (g.tur === "okey") {
      if (kazanan >= 0) { son[kazanan] = okeyAtti ? 2 : 1; g.toplam[kazanan] += son[kazanan]; }
      baslik = kazanan < 0 ? "Taşlar bitti · El berabere" : kazanan === 0 ? "Tebrikler, eli bitirdin!" : ISIM[kazanan] + " eli bitirdi";
      alt = kazanan >= 0 ? (sekil === "cift" ? "7 çiftle bitirdi." : "Seri ve gruplarla bitirdi.") + (okeyAtti ? " Okey atarak bitirdi: çifte puan!" : "") : "";
    } else {
      [0, 1, 2, 3].forEach(function (p) {
        if (p === kazanan) son[p] = -101;
        else if (!g.acti[p]) son[p] = 202;
        else son[p] = eller[p].reduce(function (s, t) { return s + tasDeger(t); }, 0) * (g.ciftActi[p] ? 2 : 1);
        g.toplam[p] += son[p];
      });
      baslik = kazanan < 0 ? "Taşlar bitti · El sona erdi" : kazanan === 0 ? "Tebrikler, 101 elini bitirdin!" : ISIM[kazanan] + " eli bitirdi";
      alt = "Bitiren −101, açamayan +202, açanlar elindeki taşların toplamı kadar ceza alır.";
    }
    g.sonEl = son;
    if (kazanan === 0) { ses("kazan"); try { if (window.Puan) window.Puan.ekle(g.tur); } catch (_) {} }
    tasCiz();
    var kazElHtml = "";
    if (kazanan > 0 && g.tur === "okey") {
      var r = C.coz(eller[kazanan], g.okey, "cover"), cf = C.ciftler(eller[kazanan], g.okey);
      var gruplar = sekil === "cift" ? cf.pairs : r.sets.map(function (s) { return sirali(s); });
      kazElHtml = '<div class="agm-kazel">' + gruplar.map(function (gr) { return '<span class="agm-grup">' + gr.map(function (t) { return tasHtml(t, "kucuk"); }).join("") + "</span>"; }).join("") + "</div>";
    }
    var tab = '<table class="agm-tablo"><tr><th>Oyuncu</th><th>Bu el</th><th>Toplam</th></tr>' + [0, 1, 2, 3].map(function (p) { return "<tr" + (p === 0 ? ' class="ben"' : "") + "><td>" + ISIM[p] + "</td><td>" + (g.tur === "yuzbir" ? (son[p] > 0 ? "+" : "") + son[p] : (son[p] ? "+" + son[p] : "—")) + "</td><td><b>" + g.toplam[p] + "</b></td></tr>"; }).join("") + "</table>";
    setTimeout(function () {
      if (!g || !g.bitti) return;
      pencere('<div class="agm-kupa">' + (kazanan === 0 ? "🏆" : kazanan < 0 ? "🤝" : "🎲") + "</div><h3>" + baslik + "</h3><p class=\"agm-not\">" + alt + "</p>" + kazElHtml + tab + '<div class="agm-dugmeler"><button class="agm-btn altin" data-g="yeniel">Sonraki el</button><button class="agm-btn" data-g="yenioyun">Yeni oyun</button><button class="agm-btn" data-g="geri">Masalara dön</button></div>');
    }, 650);
    durum(baslik);
  }

  /* --- sürükle bırak --- */
  var surukle = null;
  function basla(e) {
    if (!g || g.tur === "batak" || g.bitti) return;
    var rt = e.target.closest(".agm-rt"), deste = e.target.closest(".agm-deste.aktif"), yig = e.target.closest(".agm-yigin.aktif");
    if (!rt && !deste && !yig) return;
    var p0 = nokta(e);
    surukle = { id: rt ? rt.dataset.id : null, kaynak: rt ? "raf" : deste ? "deste" : "yigin", x: p0.x, y: p0.y, hareket: false, el: rt, hayal: null, pid: e.pointerId };
    try { kok.setPointerCapture(e.pointerId); } catch (_) {}
    kok.addEventListener("pointermove", hareket); kok.addEventListener("pointerup", birak); kok.addEventListener("pointercancel", iptal);
  }
  function hareket(e) {
    if (!surukle || e.pointerId !== surukle.pid) return;
    var p = nokta(e);
    if (!surukle.hareket && Math.hypot(p.x - surukle.x, p.y - surukle.y) > 7) {
      surukle.hareket = true;
      var html = surukle.kaynak === "raf" ? surukle.el.innerHTML : surukle.kaynak === "yigin" ? (yigUst(3) ? tasHtml(yigUst(3)) : "") : '<span class="agm-arka tek"></span>';
      var h = document.createElement("div"); h.className = "agm-ucan surukle"; h.innerHTML = html;
      var ref = q(".agm-yuva"); var r = ref ? yr(ref) : { w: 40, h: 54 };
      h.style.width = r.w + "px"; h.style.height = r.h + "px"; surukle.w = r.w; surukle.h = r.h;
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
    return el.closest(".agm-yuva,[data-yigin='0'],[data-hedef]");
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
      if (s.kaynak === "raf") { g.secili = g.secili === s.id ? null : s.id; var r0 = masaEl.querySelectorAll(".agm-rt .agm-tas"); r0.forEach(function (x) { x.classList.remove("secili"); }); if (g.secili && s.el) s.el.querySelector(".agm-tas").classList.add("secili"); ses("tas"); }
      if (g.sira === 0 && !g.cekti) cek(s.kaynak === "deste" ? "deste" : "yigin");
      return;
    }
    if (!hedef) return;
    if (s.kaynak === "raf") {
      if (hedef.classList.contains("agm-yuva")) {
        var to = +hedef.dataset.yuva, from = g.raf.findIndex(function (t) { return t && t.id === s.id; });
        if (from < 0 || to === from) return;
        var t = g.raf[from];
        if (!g.raf[to]) { g.raf[from] = null; g.raf[to] = t; }
        else { /* araya sok: hedefin satırında boşluğa doğru kaydır */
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
  /* seçili taşı tıklayarak at: kendi yığınına dokun */
  document.addEventListener("click", function (e) {
    if (!acik() || !g || g.tur === "batak") return;
    var y = e.target.closest && e.target.closest('#agm [data-yigin="0"]');
    if (y && g.secili) { e.preventDefault(); at(g.secili); }
  }, true);

  /* =====================================================================
     BATAK
     ===================================================================== */
  var RENKLER = ["♠", "♥", "♦", "♣"], RUTBE = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
  function kartDeste() { var d = []; RENKLER.forEach(function (s) { RUTBE.forEach(function (r, i) { d.push({ s: s, r: r, v: i + 2, id: s + r }); }); }); return karistir(d); }
  function kirmizi(s) { return s === "♥" || s === "♦"; }
  function kartHtml(c, ek) {
    if (!c) return "";
    var yuz = c.v > 10 && c.v < 14;
    return '<span class="agm-kart' + (kirmizi(c.s) ? " kirmizi" : "") + (ek ? " " + ek : "") + '" aria-label="' + c.r + " " + c.s + '"><i class="kk ust"><b>' + c.r + "</b>" + c.s + '</i><span class="ko' + (yuz ? " yuz" : "") + '">' + (yuz ? "<b>" + c.r + "</b>" + c.s : c.s) + '</span><i class="kk alt"><b>' + c.r + "</b>" + c.s + "</i></span>";
  }
  function kartSirala(a, b) { var o = { "♠": 0, "♥": 1, "♣": 2, "♦": 3 }; return (o[a.s] - o[b.s]) || (b.v - a.v); }
  function batakBasla(yeniOyun) {
    var eski = g && g.tur === "batak" && !yeniOyun ? g : null;
    var d = kartDeste(), dagitan = eski ? (eski.dagitan + 1) % 4 : 3;
    g = { tur: "batak", eller: [0, 1, 2, 3].map(function () { return d.splice(0, 13); }), dagitan: dagitan, asama: "ihale", ihale: [null, null, null, null], pas: [false, false, false, false],
      enYuksek: 0, alan: -1, koz: null, kozKirildi: false, yer: [], baslatan: -1, sira: (dagitan + 1) % 4, aldi: [0, 0, 0, 0],
      toplam: eski ? eski.toplam : [0, 0, 0, 0], elNo: eski ? eski.elNo + 1 : 1, sonEl: null };
    g.eller[0].sort(kartSirala);
    olcu();
    kok.querySelector("#agmAd").textContent = "BATAK";
    kok.querySelector("#agmAlt").textContent = "İHALELİ · " + g.elNo + ". EL";
    batakCiz(); ses("kart");
    durum("Kartlar dağıtıldı. İhale " + ISIM[g.sira] + "'dan başlıyor.");
    batakDongu(nesil);
  }
  function guc(el) {
    var p = 0, say = {};
    el.forEach(function (c) { say[c.s] = (say[c.s] || 0) + 1; if (c.v === 14) p += 1; else if (c.v === 13) p += 0.75; else if (c.v === 12) p += 0.4; else if (c.v === 11) p += 0.15; });
    var uz = Object.keys(say).map(function (s) { return say[s]; }).sort(function (a, b) { return b - a; });
    p += Math.max(0, (uz[0] || 0) - 3) * 0.9 + Math.max(0, (uz[1] || 0) - 4) * 0.4;
    return p;
  }
  function enIyiKoz(el) { var say = {}, puan = {}; el.forEach(function (c) { say[c.s] = (say[c.s] || 0) + 1; puan[c.s] = (puan[c.s] || 0) + c.v; }); return RENKLER.slice().sort(function (a, b) { return ((say[b] || 0) * 20 + (puan[b] || 0)) - ((say[a] || 0) * 20 + (puan[a] || 0)); })[0]; }
  function kazananKart(yer) {
    var b = yer[0];
    for (var i = 1; i < yer.length; i++) { var x = yer[i], xk = x.c.s === g.koz, bk = b.c.s === g.koz; if ((xk && !bk) || (x.c.s === b.c.s && x.c.v > b.c.v)) b = x; }
    return b;
  }
  function yasal(el, yer) {
    if (!yer.length) {
      if (!g.kozKirildi) { var kozsuz = el.filter(function (c) { return c.s !== g.koz; }); if (kozsuz.length) return kozsuz; }
      return el.slice();
    }
    var L = yer[0].c.s, w = kazananKart(yer).c, ayni = el.filter(function (c) { return c.s === L; });
    if (ayni.length) {
      if (w.s === L) { var yuksek = ayni.filter(function (c) { return c.v > w.v; }); if (yuksek.length) return yuksek; }
      return ayni;
    }
    var kozlar = el.filter(function (c) { return c.s === g.koz; });
    if (kozlar.length) {
      if (w.s === g.koz) { var yk = kozlar.filter(function (c) { return c.v > w.v; }); if (yk.length) return yk; }
      return kozlar;
    }
    return el.slice();
  }
  function batakCiz() {
    if (!g) return;
    var h = "";
    [1, 2, 3].forEach(function (p) {
      var bilgi = g.asama === "ihale" ? (g.pas[p] ? "Pas" : g.ihale[p] ? "İhale " + g.ihale[p] : "") : (g.alan === p ? "İhale " + g.enYuksek + " · " : "") + g.aldi[p] + " el";
      h += koltukHtml(p, "<small>" + bilgi + "</small>");
      var n = g.eller[p].length;
      h += '<div class="agm-arkalar a-' + YER[p] + '">' + new Array(Math.min(n, 13)).fill('<span class="agm-karka"></span>').join("") + "</div>";
    });
    var benBilgi = g.asama === "ihale" ? (g.pas[0] ? "Pas" : g.ihale[0] ? "İhale " + g.ihale[0] : "") : (g.alan === 0 ? "İhale " + g.enYuksek + " · " : "") + g.aldi[0] + " el";
    h += koltukHtml(0, "<small>" + (benBilgi ? benBilgi + " · " : "") + g.toplam[0] + " puan</small>");
    h += '<div class="agm-cuha"><div class="agm-logo">ARENA</div></div>';
    h += '<div class="agm-bilgi">' + (g.koz ? '<span class="agm-koz' + (kirmizi(g.koz) ? " kirmizi" : "") + '">KOZ ' + g.koz + "</span>" : "") + (g.alan >= 0 ? "<span>İhale: <b>" + ISIM[g.alan] + " · " + g.enYuksek + "</b></span>" : g.enYuksek ? "<span>En yüksek: <b>" + g.enYuksek + "</b></span>" : "") + "</div>";
    h += '<div class="agm-yer">' + [0, 1, 2, 3].map(function (p) { var x = g.yer.find(function (y) { return y.p === p; }); return '<span class="agm-yerk yk-' + YER[p] + '" data-yer="' + p + '">' + (x ? kartHtml(x.c) : "") + "</span>"; }).join("") + "</div>";
    var oyna = g.asama === "oyun" && g.sira === 0, yl = oyna ? yasal(g.eller[0], g.yer) : [];
    var el = g.eller[0], n = el.length;
    h += '<div class="agm-el" style="--n:' + n + '">' + el.map(function (c, i) {
      var uygun = yl.indexOf(c) >= 0, aci = (i - (n - 1) / 2) * 2.2, dy = Math.pow(i - (n - 1) / 2, 2) * 0.9;
      return '<button class="agm-elk' + (oyna ? (uygun ? " uygun" : " soluk") : "") + '" data-g="kart" data-id="' + c.id + '" style="--i:' + i + ";--a:" + aci.toFixed(1) + "deg;--dy:" + dy.toFixed(1) + 'px">' + kartHtml(c) + "</button>";
    }).join("") + "</div>";
    h += '<div class="agm-panel" id="agmPanel"></div>';
    masaEl.innerHTML = h;
    halkaUygula();
  }
  function balon(p, yazi) {
    var k = q('[data-koltuk="' + p + '"]'); if (!k) return;
    var b = document.createElement("div"); b.className = "agm-balon"; b.textContent = yazi; k.appendChild(b);
    setTimeout(function () { b.classList.add("git"); }, 1300); setTimeout(function () { b.remove(); }, 1800);
  }
  var batakBekleyen = null;
  function batakTik(a, b) {
    if (a === "ihale" && g.asama === "ihale" && g.sira === 0 && batakBekleyen) { var f = batakBekleyen; batakBekleyen = null; f(+b.dataset.n); return; }
    if (a === "koz" && g.asama === "koz" && batakBekleyen) { var f2 = batakBekleyen; batakBekleyen = null; f2(b.dataset.s); return; }
    if (a === "kart" && g.asama === "oyun" && g.sira === 0 && batakBekleyen) {
      var c = g.eller[0].find(function (x) { return x.id === b.dataset.id; }); if (!c) return;
      if (yasal(g.eller[0], g.yer).indexOf(c) < 0) { durum(kuralMesaj(c)); var e = b; if (e.animate) e.animate([{ transform: "translateY(0)" }, { transform: "translateY(-8px)" }, { transform: "translateY(0)" }], { duration: 220 }); return; }
      var f3 = batakBekleyen; batakBekleyen = null; f3(c);
    }
  }
  function kuralMesaj(c) {
    if (!g.yer.length) return "Koz henüz kırılmadı: kozla başlayamazsın.";
    var L = g.yer[0].c.s;
    if (g.eller[0].some(function (x) { return x.s === L; })) return c.s === L ? "Yerdeki kartı geçebiliyorsan büyüğünü atmalısın." : "Yerdeki renge (" + L + ") uymalısın.";
    return "Elinde o renk yok: koz (" + g.koz + ") atmalısın" + (kazananKart(g.yer).c.s === g.koz ? " ve yerdeki kozu geçmelisin." : ".");
  }
  async function batakDongu(n) {
    /* İHALE */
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
        teklif = await new Promise(function (r) { batakBekleyen = r; });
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
    if (!g.enYuksek) { durum("Herkes pas geçti. Kartlar yeniden dağıtılıyor…"); await bekle(1300); if (g && n === nesil) { var tp = g.toplam, en = g.elNo; batakBasla(false); g.toplam = tp; g.elNo = en; } return; }
    /* KOZ */
    g.asama = "koz"; batakCiz();
    if (g.alan === 0) {
      kozPanel(); durum("İhaleyi " + g.enYuksek + " ile aldın. Koz rengini seç.");
      sureBaslat(0, SURE, function () { if (batakBekleyen) { var f = batakBekleyen; batakBekleyen = null; f(enIyiKoz(g.eller[0])); } });
      g.koz = await new Promise(function (r) { batakBekleyen = r; }); sureDurdur();
    } else { await bekle(700); g.koz = enIyiKoz(g.eller[g.alan]); balon(g.alan, "Koz " + g.koz); }
    if (!g || n !== nesil) return;
    durum((g.alan === 0 ? "Sen" : ISIM[g.alan]) + " ihaleyi " + g.enYuksek + " ile aldı. Koz " + g.koz + ". İlk eli ihaleyi alan açar.");
    g.asama = "oyun"; g.sira = g.alan; batakCiz(); await bekle(900);
    /* OYUN: 13 el */
    for (var tur = 0; tur < 13; tur++) {
      g.yer = []; g.baslatan = g.sira;
      for (var k = 0; k < 4; k++) {
        if (!g || n !== nesil) return;
        var o = g.sira, kart;
        batakCiz();
        if (o === 0) {
          sureBaslat(0, SURE, function () { if (batakBekleyen) { var f = batakBekleyen; batakBekleyen = null; var y = yasal(g.eller[0], g.yer); f(y[y.length - 1]); } });
          if (!g.yer.length) durum("Sıra sende: ilk kartı at" + (g.kozKirildi ? "." : " (koz kırılmadan kozla başlanmaz)."));
          else durum("Sıra sende: parlayan kartlardan birini at.");
          kart = await new Promise(function (r) { batakBekleyen = r; }); sureDurdur();
        } else {
          sureBaslat(o, 1); await bekle(520 + Math.random() * 380);
          kart = botKart(o);
        }
        if (!g || n !== nesil) return;
        await kartOyna(o, kart);
        g.sira = (o + 1) % 4;
      }
      var w = kazananKart(g.yer).p;
      g.aldi[w]++; batakCiz();
      var yk = q('[data-yer="' + w + '"] .agm-kart'); if (yk) yk.classList.add("parla");
      durum((w === 0 ? "Eli sen aldın" : ISIM[w] + " eli aldı") + " · " + (g.aldi[w]) + " el");
      await bekle(900); if (!g || n !== nesil) return;
      /* kartları alana topla */
      var hedef = q('[data-koltuk="' + w + '"] .agm-av'), hr = hedef ? yr(hedef) : { x: W / 2, y: H / 2, w: 1, h: 1 };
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
    if (p === 0) { var e = q('.agm-elk[data-id="' + c.id + '"]'); kaynak = e ? yr(e) : null; }
    else { var a = q(".a-" + YER[p]); kaynak = a ? yr(a) : null; }
    g.eller[p].splice(g.eller[p].indexOf(c), 1);
    if (c.s === g.koz) g.kozKirildi = true;
    g.yer.push({ p: p, c: c });
    batakCiz();
    var hedef = q('[data-yer="' + p + '"] .agm-kart');
    if (hedef) { hedef.style.visibility = "hidden"; await uc(kartHtml(c), kaynak, yr(hedef), 340); if (hedef.isConnected) hedef.style.visibility = ""; }
    ses("kart");
  }
  function botKart(p) {
    var el = g.eller[p], y = yasal(el, g.yer);
    var artan = y.slice().sort(function (a, b) { return a.v - b.v; });
    if (!g.yer.length) {
      var as = artan.filter(function (c) { return c.v === 14 && c.s !== g.koz; }); if (as.length) return as[0];
      if (g.kozKirildi) { var kozA = artan.filter(function (c) { return c.s === g.koz && c.v >= 13; }); if (kozA.length && p === g.alan) return kozA[kozA.length - 1]; }
      var say = {}; el.forEach(function (c) { say[c.s] = (say[c.s] || 0) + 1; });
      var kisa = artan.slice().sort(function (a, b) { return (say[a.s] - say[b.s]) || (a.v - b.v); });
      return kisa[0];
    }
    var w = kazananKart(g.yer);
    var gecen = artan.filter(function (c) { return (c.s === g.koz && w.c.s !== g.koz) || (c.s === w.c.s && c.v > w.c.v); });
    var sonOyuncu = g.yer.length === 3;
    if (gecen.length) return sonOyuncu ? gecen[0] : gecen[gecen.length - 1].v === 14 ? gecen[gecen.length - 1] : gecen[0];
    return artan[0];
  }
  function ihalePanel() {
    var p = q("#agmPanel"); if (!p) return;
    var min = Math.max(5, g.enYuksek + 1), d = "";
    for (var i = min; i <= 13; i++) d += '<button class="agm-btn ihale" data-g="ihale" data-n="' + i + '">' + i + "</button>";
    p.innerHTML = '<div class="agm-ihale"><b>İhale</b>' + d + '<button class="agm-btn pas" data-g="ihale" data-n="0">Pas</button></div>';
  }
  function kozPanel() {
    var p = q("#agmPanel"); if (!p) return;
    p.innerHTML = '<div class="agm-ihale"><b>Koz seç</b>' + RENKLER.map(function (s) { return '<button class="agm-btn kozb' + (kirmizi(s) ? " kirmizi" : "") + '" data-g="koz" data-s="' + s + '">' + s + "</button>"; }).join("") + "</div>";
  }
  function batakSonu() {
    var son = [0, 1, 2, 3].map(function (p) { if (p === g.alan) return g.aldi[p] >= g.enYuksek ? g.aldi[p] : -g.enYuksek; return g.aldi[p]; });
    son.forEach(function (v, p) { g.toplam[p] += v; }); g.sonEl = son; g.asama = "bitti";
    var tuttu = g.aldi[g.alan] >= g.enYuksek;
    var benKazandi = (g.alan === 0 && tuttu) || (g.alan !== 0 && !tuttu && g.aldi[0] >= 3);
    if (benKazandi) { ses("kazan"); try { if (window.Puan) window.Puan.ekle("batak"); } catch (_) {} }
    var baslik = (g.alan === 0 ? "İhaleni " : ISIM[g.alan] + " ihalesini ") + (tuttu ? "tutturdu" : "tutturamadı") + " (" + g.aldi[g.alan] + "/" + g.enYuksek + ")";
    if (g.alan === 0) baslik = tuttu ? "Tebrikler! İhaleni tutturdun (" + g.aldi[0] + "/" + g.enYuksek + ")" : "İhaleni tutturamadın (" + g.aldi[0] + "/" + g.enYuksek + ")";
    var tab = '<table class="agm-tablo"><tr><th>Oyuncu</th><th>Aldığı</th><th>Bu el</th><th>Toplam</th></tr>' + [0, 1, 2, 3].map(function (p) { return "<tr" + (p === 0 ? ' class="ben"' : "") + "><td>" + ISIM[p] + (p === g.alan ? " ★" : "") + "</td><td>" + g.aldi[p] + "</td><td>" + (son[p] > 0 ? "+" : "") + son[p] + "</td><td><b>" + g.toplam[p] + "</b></td></tr>"; }).join("") + "</table>";
    durum(baslik);
    pencere('<div class="agm-kupa">' + (benKazandi ? "🏆" : "🃏") + "</div><h3>" + baslik + "</h3>" + tab + '<p class="agm-not">★ ihaleyi alan. Tutturan aldığı el kadar artı, tutturamayan ihalesi kadar eksi alır.</p><div class="agm-dugmeler"><button class="agm-btn altin" data-g="yeniel">Sonraki el</button><button class="agm-btn" data-g="yenioyun">Yeni oyun</button><button class="agm-btn" data-g="geri">Masalara dön</button></div>');
  }

  /* ---------- stil ---------- */
  function stil() {
    if (document.getElementById("agmStil")) return;
    var s = document.createElement("style"); s.id = "agmStil";
    s.textContent = [
      "#agm{position:fixed;inset:0;z-index:30010;overflow:hidden;background:#04140f;color:#fff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-user-select:none;user-select:none;touch-action:none}",
      "#agm[hidden]{display:none!important}",
      ".agm-sahne{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;overflow:clip}",
      "#agm.agm-mtas .agm-sahne{background:radial-gradient(ellipse 75% 70% at 50% 45%,#1f7d6c 0%,#145a50 45%,#0b3a35 78%,#06231f 100%)}",
      "#agm.agm-batak .agm-sahne{background:radial-gradient(ellipse at 50% 30%,#22324d,#0b1424 70%,#050a13)}",
      ".agm-sahne:before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.18;background:repeating-linear-gradient(45deg,#0000 0 2px,#00000022 2px 4px),repeating-linear-gradient(-45deg,#0000 0 3px,#ffffff0c 3px 5px)}",
      ".agm-ust{position:absolute;left:0;right:0;top:0;height:40px;display:flex;align-items:center;gap:8px;padding:4px max(8px,env(safe-area-inset-right)) 0 max(8px,env(safe-area-inset-left));box-sizing:border-box;z-index:5}",
      ".agm-ikon{width:36px;height:34px;flex:none;border-radius:10px;border:1px solid #ffffff40;background:linear-gradient(#ffffff22,#00000033);color:#fff;font:900 17px/1 system-ui;box-shadow:0 2px 6px #0007}",
      ".agm-baslik{display:flex;flex-direction:column;line-height:1;min-width:0}.agm-baslik b{font:900 16px/1 Georgia,serif;color:#ffe08a;letter-spacing:.5px;text-shadow:0 2px 2px #000}.agm-baslik small{font:700 9px system-ui;color:#cfe;letter-spacing:.8px;margin-top:2px;white-space:nowrap}",
      ".agm-durum{flex:1;min-width:0;padding:6px 12px;border-radius:999px;background:#0008;border:1px solid #ffffff2a;text-align:center;font:700 clamp(11px,1.5vw,13px)/1.2 system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".agm-masa{position:absolute;left:0;right:0;top:40px;bottom:0;overflow:clip}",
      ".agm-ucus{position:absolute;inset:0;pointer-events:none;z-index:50}",
      ".agm-ucan{position:absolute;left:0;top:0;will-change:transform;filter:drop-shadow(0 8px 8px #0008)}.agm-ucan>*{width:100%!important;height:100%!important}",
      ".agm-ucan.surukle{transition:none;z-index:60}",
      /* koltuk */
      ".agm-koltuk{position:absolute;display:flex;align-items:center;gap:6px;z-index:3}",
      ".agm-av{position:relative;width:44px;height:44px;flex:none;border-radius:50%;display:grid;place-items:center;font-size:24px;background:radial-gradient(circle at 35% 30%,#4f7fa6,#173552 70%);border:2px solid #e9c46a;box-shadow:0 3px 8px #0009}",
      ".agm-halka{position:absolute;inset:-5px;width:54px;height:54px;transform:rotate(-90deg);pointer-events:none}.agm-halka circle{fill:none;stroke:#7dff9a;stroke-width:3.5;stroke-dasharray:157;stroke-dashoffset:157;stroke-linecap:round}",
      ".agm-koltuk:not(.sira) .agm-halka{opacity:0}.agm-koltuk.sira .agm-av{box-shadow:0 0 0 2px #7dff9a55,0 0 16px #7dff9a88}",
      ".agm-ad{display:flex;flex-direction:column;line-height:1.1;text-shadow:0 1px 2px #000}.agm-ad b{font:800 13px system-ui}.agm-ad small{font:600 10px system-ui;color:#d7f2ea;white-space:nowrap}",
      ".agm-balon{position:absolute;left:50%;top:-30px;transform:translateX(-50%);padding:5px 12px;border-radius:12px;background:#fff;color:#123;font:900 14px system-ui;box-shadow:0 4px 10px #0007;white-space:nowrap;animation:agmBalon .25s ease-out;transition:opacity .4s,transform .4s;z-index:9}.agm-balon:after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:#fff}.agm-balon.git{opacity:0;transform:translate(-50%,-8px)}",
      "@keyframes agmBalon{from{transform:translate(-50%,8px) scale(.6);opacity:0}}",
      /* düğmeler */
      ".agm-btn{min-height:34px;padding:0 14px;border-radius:999px;border:1px solid #ffffff55;background:linear-gradient(#2d5f86,#173550);color:#fff;font:800 13px system-ui;box-shadow:inset 0 1px #ffffff40,0 3px 6px #0008;white-space:nowrap}",
      ".agm-btn:active{transform:translateY(1px)}.agm-btn.kucuk{min-height:30px;padding:0 10px;font-size:12px;background:linear-gradient(#24485f,#122a3a)}",
      ".agm-btn.altin{border-color:#ffe08a;background:linear-gradient(#f6cf5d,#b77b12);color:#2b1700;text-shadow:none}",
      /* pencere */
      ".agm-pencere{position:absolute;inset:0;z-index:80;display:grid;place-items:center;background:#000a;animation:agmFade .2s}.agm-pencere[hidden]{display:none}",
      "@keyframes agmFade{from{opacity:0}}",
      ".agm-kutu{max-width:min(560px,92%);max-height:92%;overflow:auto;padding:14px 18px;border-radius:18px;border:2px solid #e9c46a;background:linear-gradient(160deg,#143a4a,#071a24);box-shadow:0 18px 40px #000c;text-align:center}",
      ".agm-kutu h3{margin:2px 0 6px;font:900 18px Georgia,serif;color:#ffe08a}.agm-kupa{font-size:38px;line-height:1}.agm-not{margin:6px 0;font-size:11px;color:#cde}",
      ".agm-tablo{width:100%;border-collapse:collapse;margin:6px 0;font-size:13px}.agm-tablo th{color:#9fd;font-size:11px;font-weight:700}.agm-tablo td,.agm-tablo th{padding:4px 6px;border-bottom:1px solid #ffffff1c}.agm-tablo tr.ben td{color:#ffe08a}",
      ".agm-dugmeler{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px}",
      ".agm-kazel{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:6px 0;--tw:24px;--th:33px}.agm-grup{display:flex;gap:1px}",
      /* --- taşlar --- */
      ".agm-tas{position:relative;box-sizing:border-box;width:var(--tw,44px);height:var(--th,60px);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:calc(var(--tw,44px)*.12);border-radius:calc(var(--tw,44px)*.14);background:linear-gradient(180deg,#fffef8 0%,#f7f0dc 62%,#e6d9b6 100%);box-shadow:inset 0 -4px 0 #d2c193,inset 0 1px 0 #fff,inset 1px 0 0 #fff8,0 2px 3px #0007;transition:transform .12s}",
      ".agm-tas b{font:900 calc(var(--tw,44px)*.6)/1 'Arial Black',Arial,system-ui;letter-spacing:-1px}",
      ".agm-tas i{margin-top:calc(var(--tw,44px)*.06);width:calc(var(--tw,44px)*.2);height:calc(var(--tw,44px)*.2);border-radius:50%;background:currentColor;opacity:.9;box-shadow:inset 0 -1px 1px #0005}",
      ".agm-tas.r-red{color:#d0222e}.agm-tas.r-blue{color:#1c5fc4}.agm-tas.r-black{color:#1d1d1f}.agm-tas.r-yellow{color:#e08a00}.agm-tas.r-joker{color:#11804a}",
      ".agm-tas.r-joker b{font-size:calc(var(--tw,44px)*.66)}.agm-tas.r-joker i{display:none}",
      ".agm-tas.okey:after{content:'';position:absolute;right:3px;top:3px;width:6px;height:6px;border-radius:50%;background:#f4b400;box-shadow:0 0 4px #f4b400}",
      ".agm-tas.secili{transform:translateY(-9px);box-shadow:inset 0 -4px 0 #d2c193,0 0 0 2px #ffd34f,0 6px 10px #0008}",
      ".agm-tas.kucuk{--tw:calc(var(--tws,24px));--th:calc(var(--tws,24px)*1.36);border-radius:4px;padding-top:2px;box-shadow:inset 0 -2px 0 #d2c193,0 1px 2px #0007}.agm-tas.kucuk b{letter-spacing:0}",
      ".agm-tas-bos{display:block;width:var(--tw);height:var(--th);border-radius:calc(var(--tw)*.14);border:2px dashed #ffffff35}",
      ".agm-arka{display:block;width:var(--tw);height:var(--th);border-radius:calc(var(--tw)*.14);background:linear-gradient(180deg,#fffef8,#efe5c8 70%,#dccb9e);box-shadow:inset 0 -4px 0 #cbb88a,0 2px 3px #0008}",
      ".agm-arka.tek{width:100%;height:100%}",
      /* deste/gösterge/yığın */
            ".agm-orta{position:absolute;left:50%;top:calc((100% - var(--th)*2 - 26px + 52px)/2);transform:translate(-50%,-50%);display:flex;align-items:center;gap:22px;z-index:2}",
      
      ".agm-deste{position:relative;width:calc(var(--tw) + 8px);height:calc(var(--th) + 8px);cursor:pointer}.agm-deste .agm-arka{position:absolute}.agm-deste .agm-arka:nth-child(1){left:0;top:8px}.agm-deste .agm-arka:nth-child(2){left:4px;top:4px}.agm-deste .agm-arka:nth-child(3){left:8px;top:0}",
      ".agm-deste em{position:absolute;right:-8px;bottom:-6px;padding:1px 6px;border-radius:9px;background:#0a2e2a;border:1px solid #ffffff50;font:800 10px system-ui;font-style:normal}",
      ".agm-deste.aktif .agm-arka:nth-child(3),.agm-yigin.aktif .agm-tas{box-shadow:inset 0 -4px 0 #cbb88a,0 0 0 2px #7dff9a,0 0 16px #7dff9a}",
      ".agm-gosterge{display:flex;flex-direction:column;align-items:center;gap:3px}.agm-gosterge small,.agm-yigin small{font:700 9px system-ui;color:#cfe}.agm-gtas{transform:rotate(-8deg)}",
      ".agm-bitir{width:calc(var(--tw)*1.5);height:calc(var(--th) + 6px);display:grid;place-items:center;text-align:center;border-radius:12px;border:2px dashed #ffffff40;font:900 9px/1.2 system-ui;color:#ffffffaa}",
      ".agm-bitir.aktif{border-color:#ffd34f;color:#ffe08a;background:#ffd34f14}.agm-bitir.hedefte,.agm-per.hedefte,[data-yigin='0'].hedefte{outline:3px solid #7dff9a;outline-offset:2px;border-radius:10px}",
      ".agm-yigin{position:absolute;z-index:2;display:grid;place-items:center;padding:4px;border-radius:12px;background:#00000026;border:1px solid #ffffff1c}",
      ".agm-yigin>.agm-tas,.agm-yigin>.agm-tas-bos{position:relative;z-index:1}.agm-alt-tas{position:absolute;width:var(--tw);height:var(--th);border-radius:calc(var(--tw)*.14);background:#efe5c8;transform:translate(3px,3px) rotate(4deg);box-shadow:0 2px 3px #0007}",
      ".agm-yigin.y-0{right:calc((50% - var(--rw)/2)/2 - var(--tw)/2 - 5px);bottom:calc(var(--th)*.45)}",
      ".agm-yigin.y-3{left:calc((50% - var(--rw)/2)/2 - var(--tw)/2 - 5px);bottom:calc(var(--th)*.45)}",
      ".agm-yigin.y-1{right:12%;top:6px}.agm-yigin.y-2{left:12%;top:6px}",
      
      /* koltuk yerleri */
      ".agm-sahne .k-ust{left:50%;top:4px;transform:translateX(-50%)}",
      ".agm-sahne .k-sol{left:max(10px,env(safe-area-inset-left));top:17%;flex-direction:column;text-align:center}.agm-sahne .k-sag{right:max(10px,env(safe-area-inset-right));top:17%;flex-direction:column;text-align:center}",
      ".agm-sahne .k-sol .agm-ad,.agm-sahne .k-sag .agm-ad{align-items:center}",
      "#agm.agm-mtas .k-alt{left:calc((50% - var(--rw)/2)/2);transform:translateX(-50%);bottom:calc(var(--th)*1.45 + 26px);flex-direction:column;text-align:center}#agm.agm-mtas .k-alt .agm-ad{align-items:center}",
      /* ıstaka */
      ".agm-istaka{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);padding:7px 9px 9px;border-radius:12px 12px 16px 16px;background:linear-gradient(180deg,#a46a3a 0%,#7b4a24 40%,#5a3417 100%);box-shadow:inset 0 2px 0 #c98d55,inset 0 -3px 0 #3c210d,0 10px 20px #0009;z-index:4}",
      ".agm-raf{display:grid;grid-template-columns:repeat(var(--kol),var(--tw));grid-auto-rows:var(--th);gap:6px 3px;position:relative}",
      ".agm-raf:before,.agm-raf:after{content:'';position:absolute;left:-9px;right:-9px;height:6px;background:linear-gradient(#4a2a10,#6b3f1c);box-shadow:0 1px 0 #c98d5566;z-index:0}.agm-raf:before{top:calc(var(--th) - 1px)}.agm-raf:after{bottom:-4px}",
      ".agm-yuva{position:relative;z-index:1;width:var(--tw);height:var(--th);border-radius:calc(var(--tw)*.14)}.agm-yuva.hedefte{background:#7dff9a33;box-shadow:inset 0 0 0 2px #7dff9a}",
      ".agm-rt{display:block;touch-action:none;cursor:grab}",
      ".agm-eylem{position:absolute;right:calc((50% - var(--rw)/2)/2);transform:translateX(50%);bottom:calc(var(--th)*1.45 + 26px);display:flex;flex-direction:column;align-items:stretch;gap:6px;z-index:5}",
      /* 101 perler */
      ".agm-perler{position:absolute;bottom:calc(var(--th)*2 + 30px);overflow:auto;display:flex;flex-direction:column;gap:5px;padding:6px;border-radius:14px;background:#0000002a;border:1px solid #ffffff14;--tws:clamp(17px,2.4vw,24px);z-index:1}",
      ".agm-bosper{margin:auto;font:600 12px system-ui;color:#cfe;text-align:center;opacity:.8}",
      ".agm-persatir{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.agm-persatir em{font:800 10px system-ui;color:#ffe08a;font-style:normal;min-width:34px}",
      ".agm-per{display:flex;gap:1px;padding:3px;border-radius:7px;background:#ffffff12}",
      "#agm.agm-yb .agm-orta.yb{left:calc((50% - var(--rw)/2)/2);top:calc(17% + 80px);transform:translateX(-50%) scale(.6);transform-origin:50% 0;gap:10px}",
      "#agm.agm-yb .agm-perler{left:calc(50% - var(--rw)/2);right:calc(50% - var(--rw)/2);top:54px}",
      /* --- batak --- */
      ".agm-cuha{position:absolute;left:12%;right:12%;top:2%;bottom:calc(var(--ch)*.62 + 20px);border-radius:50%/46%;background:radial-gradient(ellipse at 50% 42%,#18915a 0%,#0e7444 50%,#0a5232 80%);border:10px solid #6b3a1f;box-shadow:inset 0 0 0 3px #c99a5b,inset 0 0 40px #0008,0 12px 26px #000b;z-index:0}",
      ".agm-logo{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:900 34px Georgia,serif;color:#ffffff10;letter-spacing:6px}",
      ".agm-batak .k-alt{left:max(10px,env(safe-area-inset-left));bottom:8px;z-index:6;flex-direction:column;text-align:center}.agm-batak .k-alt .agm-ad{align-items:center}",
      ".agm-batak .k-ust{top:2px}",
      ".agm-arkalar{position:absolute;display:flex;z-index:1}.agm-karka{display:block;width:calc(var(--cw)*.42);height:calc(var(--cw)*.6);margin-left:calc(var(--cw)*-.32);border-radius:4px;border:1.5px solid #fff;background:repeating-linear-gradient(45deg,#9b1b30 0 3px,#7a1224 3px 6px);box-shadow:0 1px 2px #0008}",
      ".a-ust{left:50%;top:6px;transform:translateX(calc(-50% + 120px))}.a-sol{left:max(14px,env(safe-area-inset-left));top:calc(17% + 90px);flex-direction:column}.a-sag{right:max(14px,env(safe-area-inset-right));top:calc(17% + 90px);flex-direction:column}",
      ".a-sol .agm-karka,.a-sag .agm-karka{margin-left:0;margin-top:calc(var(--cw)*-.5);transform:rotate(90deg)}",
      ".agm-bilgi{position:absolute;left:calc(12% + 30px);top:18px;display:flex;gap:8px;z-index:2;font:700 11px system-ui;color:#e6fff1}.agm-bilgi span{padding:3px 10px;border-radius:999px;background:#0006;white-space:nowrap}",
      ".agm-koz{font-weight:900!important;background:#fff!important;color:#111!important}.agm-koz.kirmizi{color:#c8102e!important}",
      ".agm-yer{position:absolute;left:50%;top:calc((100% - var(--ch)*.62 - 20px)/2 + 4px);width:calc(var(--cw)*3.3);height:calc(var(--ch)*2.1);transform:translate(-50%,-50%);z-index:3}",
      ".agm-yerk{position:absolute;width:var(--cw);height:var(--ch)}.yk-alt{left:50%;bottom:0;transform:translateX(-50%) rotate(2deg)}.yk-ust{left:50%;top:0;transform:translateX(-50%) rotate(-3deg)}.yk-sol{left:0;top:50%;transform:translateY(-50%) rotate(-8deg)}.yk-sag{right:0;top:50%;transform:translateY(-50%) rotate(8deg)}",
      ".agm-kart{position:relative;display:block;box-sizing:border-box;width:var(--cw);height:var(--ch);border-radius:calc(var(--cw)*.09);background:linear-gradient(160deg,#fff,#f3f1ea);border:1px solid #cfcab9;box-shadow:0 2px 4px #0007;color:#151515;overflow:hidden}",
      ".agm-kart.kirmizi{color:#c8102e}",
      ".kk{position:absolute;display:flex;flex-direction:column;align-items:center;font-style:normal;font-size:calc(var(--cw)*.2);line-height:.95}.kk b{font:900 calc(var(--cw)*.24)/1 Georgia,serif}.kk.ust{left:5%;top:4%}.kk.alt{right:5%;bottom:4%;transform:rotate(180deg)}",
      ".ko{position:absolute;inset:0;display:grid;place-items:center;font-size:calc(var(--cw)*.55)}.ko.yuz{inset:16% 18%;border:1px solid currentColor;border-radius:4px;background:linear-gradient(160deg,#fff7df,#f1e2b8);font-size:calc(var(--cw)*.24);display:flex;flex-direction:column;align-items:center;justify-content:center}.ko.yuz b{font:900 calc(var(--cw)*.42)/1 Georgia,serif}",
      ".agm-kart.parla{box-shadow:0 0 0 3px #ffd34f,0 0 18px #ffd34f}",
      ".agm-el{position:absolute;left:50%;bottom:calc(var(--ch)*-.12);width:calc(var(--cw)*.6*(var(--n) - 1) + var(--cw));height:calc(var(--ch)*1.1);transform:translateX(-50%);z-index:5}",
      ".agm-elk{position:absolute;left:calc(var(--i)*var(--cw)*.6);bottom:0;padding:0;border:0;background:none;transform:translateY(var(--dy)) rotate(var(--a));transform-origin:50% 120%;transition:transform .15s,filter .15s}",
      ".agm-elk.uygun{transform:translateY(calc(var(--dy) - 12px)) rotate(var(--a))}.agm-elk.uygun .agm-kart{box-shadow:0 0 0 2px #ffd34f,0 6px 10px #0008}.agm-elk.soluk{filter:brightness(.55)}",
      ".agm-elk:active{transform:translateY(calc(var(--dy) - 22px)) rotate(var(--a))}",
      ".agm-panel{position:absolute;left:50%;top:calc((100% - var(--ch)*.62 - 20px)/2 + 4px);transform:translate(-50%,-50%);z-index:20}",
      ".agm-ihale{display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:center;max-width:min(560px,70vw);padding:8px 10px;border-radius:16px;background:#071b14e6;border:2px solid #e9c46a;box-shadow:0 10px 24px #000b}.agm-ihale b{font:900 13px Georgia,serif;color:#ffe08a;margin-right:4px}",
      ".agm-btn.ihale{min-width:40px;padding:0 8px}.agm-btn.pas{background:linear-gradient(#6b2230,#3c0f18)}.agm-btn.kozb{min-width:52px;font-size:24px;background:#fff;color:#111;border-color:#ccc}.agm-btn.kozb.kirmizi{color:#c8102e}",
      ".agm-ucan.kucul{opacity:.9}",
      "@media (max-height:360px){.agm-ad small{display:none}.agm-av{width:36px;height:36px;font-size:20px}.agm-halka{width:46px;height:46px}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ---------- masa.js'e bağla ---------- */
  window.ArenaMasaOyunlari = {
    ac: function (id) { if (OYUNLAR.indexOf(id) >= 0) return ac2(id); return ESKI.ac(id); },
    lobby: function () { if (acik()) { nesil++; g = null; kok.hidden = true; } return ESKI.lobby(); },
    close: function () { if (acik()) kapat(); return ESKI.close(); }
  };
  /* lobi kartlarındaki "Oyna" ve "Hemen Oyna" düğmeleri */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('#arena-table-modal [data-at="start"],#arena-table-modal [data-at="random"]');
    if (!b) return;
    var id = b.dataset.at === "random" ? OYUNLAR[Math.floor(Math.random() * 3)] : b.dataset.game;
    if (OYUNLAR.indexOf(id) < 0) return;
    e.preventDefault(); e.stopImmediatePropagation(); ac2(id);
  }, true);
  window.ArenaGercekMasa = { ac: ac2, kapat: kapat, durum: function () { return g; } };
})();
