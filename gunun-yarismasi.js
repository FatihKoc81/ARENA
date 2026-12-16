/* gunun-yarismasi.js — Günün Yarışması (2026-12-17).
   Herkes aynı gün aynı 10 soruyu çözer (soru seçimi İstanbul tarihine bağlı, sunucu gerekmez). Günde bir deneme;
   skor Cloudflare Worker üzerinden Firebase'e (apps/arena/gunluk/<gün>/<set>) yazılır ve günlük sıralama gösterilir.
   Soru havuzu Bilgi Kulesi'nin havuzudur (window.HAVUZ: [metin, [4 şık], doğruİndeks]).
   Menü kimliği: gununYarismasi (ArenaMiniOyunlar zincirine eklenir). Pencere z-index 99900: Ekonomi.sor (100000) üstte açılsın.
   Testler: tests/gunun-yarismasi.test.js */
(function (W) {
  "use strict";
  var ID = "gununYarismasi", SORU = 10, SURE = 20, KAYIT = "arenaGunluk_";

  // ------------------------------------------------------------ saf yardımcılar (testte de kullanılır)
  function istanbulGun(ms) { return new Date(ms + 3 * 3600 * 1000).toISOString().slice(0, 10); }
  function ozet(t) { var h = 5381, s = String(t); for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h; }
  function rastgele(tohum) { var a = tohum >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gecerliSoru(q) { return Array.isArray(q) && typeof q[0] === "string" && Array.isArray(q[1]) && q[1].length === 4 && q[2] >= 0 && q[2] < 4; }
  // Günün soruları: havuzun ilk SABIT sorusundan seçilir (havuzun sonuna yeni soru eklense de aynı gün aynı sorular gelir)
  var SABIT = 3500;
  function gununSorulari(havuz, gun) {
    var n = Math.min(havuz.length, SABIT), r = rastgele(ozet("arena-gunluk-" + gun)), secilen = [], gorulen = {};
    for (var d = 0; d < 400 && secilen.length < SORU && n > 0; d++) {
      var i = Math.floor(r() * n);
      if (gorulen[i] || !gecerliSoru(havuz[i])) continue;
      gorulen[i] = true; secilen.push(i);
    }
    return secilen;
  }
  function setOzeti(havuz, idx) { var s = ozet(idx.map(function (i) { return havuz[i][0]; }).join("|")).toString(36); return ("0000" + s).slice(-Math.max(4, s.length)); }
  function puanHesap(dogruMu, kalanSn) { return dogruMu ? 100 + Math.max(0, Math.min(SURE, kalanSn | 0)) * 5 : 0; }

  // ------------------------------------------------------------ durum
  var root = null, durum = null, sayac = null;
  function havuz() { var h = W.HAVUZ; return Array.isArray(h) ? h : []; }
  function kayitAl(gun) { try { return JSON.parse(localStorage.getItem(KAYIT + gun)) || null; } catch (e) { return null; } }
  function kayitYaz(gun, v) { try { localStorage.setItem(KAYIT + gun, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function gunYaz(gun) { try { return new Date(gun + "T12:00:00Z").toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" }); } catch (e) { return gun; } }

  function kur() {
    if (root) return;
    var st = document.createElement("style");
    st.textContent =
      "#arenaGunluk{position:fixed;inset:0;z-index:99900;display:none;flex-direction:column;align-items:center;overflow:auto;" +
      "background:radial-gradient(120% 90% at 50% 0%,#2c1d6b 0%,#120d33 55%,#07061a 100%);color:#fff;font-family:system-ui,sans-serif;" +
      "padding:calc(14px + env(safe-area-inset-top)) 16px calc(18px + env(safe-area-inset-bottom))}" +
      "#arenaGunluk.acik{display:flex}#arenaGunluk .gy-ic{width:100%;max-width:520px;display:flex;flex-direction:column;gap:12px}" +
      "#arenaGunluk .gy-ust{display:flex;align-items:center;justify-content:space-between}" +
      "#arenaGunluk .gy-kapat{width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;font-size:20px}" +
      "#arenaGunluk h2{margin:4px 0 0;font-size:26px;letter-spacing:.5px}#arenaGunluk .gy-alt{color:#c9c2ff;font-size:14px}" +
      "#arenaGunluk .gy-kart{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:14px}" +
      "#arenaGunluk .gy-btn{width:100%;min-height:50px;border-radius:14px;border:0;font:700 17px system-ui,sans-serif;color:#1b1030;" +
      "background:linear-gradient(#ffe27a,#f0a81c);margin-top:8px}#arenaGunluk .gy-btn.gri{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.2)}" +
      "#arenaGunluk .gy-soru{font-size:19px;font-weight:700;line-height:1.35;min-height:76px}" +
      "#arenaGunluk .gy-sik{display:block;width:100%;text-align:left;min-height:52px;margin-top:9px;border-radius:14px;padding:10px 14px;font:600 16px system-ui,sans-serif;" +
      "color:#fff;background:rgba(40,30,110,.85);border:1px solid rgba(160,150,255,.45)}" +
      "#arenaGunluk .gy-sik.dogru{background:#1f8a4c;border-color:#5de39a}#arenaGunluk .gy-sik.yanlis{background:#9b2a2a;border-color:#ff8a8a}" +
      "#arenaGunluk .gy-bar{height:8px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}#arenaGunluk .gy-bar i{display:block;height:100%;background:#ffd27a;transition:width .25s linear}" +
      "#arenaGunluk .gy-bilgi{display:flex;justify-content:space-between;font-size:14px;color:#d8d2ff}" +
      "#arenaGunluk .gy-bildir{background:none;border:0;color:#ffd27a;font:600 14px system-ui,sans-serif;padding:6px 0;align-self:flex-end}" +
      "#arenaGunluk .gy-satir{display:flex;justify-content:space-between;padding:7px 2px;border-bottom:1px solid rgba(255,255,255,.08);font-size:15px}" +
      "#arenaGunluk .gy-satir.ben{color:#ffd27a;font-weight:700}#arenaGunluk .gy-buyuk{font-size:40px;font-weight:800;text-align:center}";
    document.head.appendChild(st);
    root = document.createElement("div"); root.id = "arenaGunluk"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Günün Yarışması");
    document.body.appendChild(root);
    root.addEventListener("click", tikla);
  }

  function ciz(ic) { root.innerHTML = '<div class="gy-ic"><div class="gy-ust"><div><h2>📅 Günün Yarışması</h2><div class="gy-alt">' + esc(gunYaz(durum.gun)) + '</div></div>' +
    '<button class="gy-kapat" data-gy="kapat" aria-label="Kapat">✕</button></div>' + ic + "</div>"; }

  function giris() {
    durumHazirla();
    var k = kayitAl(durum.gun);
    if (!durum.idx.length) { ciz('<div class="gy-kart">Sorular yüklenemedi. Uygulamayı yeniden açıp tekrar dene.</div>'); return; }
    if (k && k.bitti) { sonuc(k); return; }
    ciz('<div class="gy-kart">Bugün herkes aynı <b>' + SORU + ' soruyu</b> çözüyor. Her soru için ' + SURE + ' saniyen var; hızlı cevap daha çok puan getirir. ' +
      'Günde <b>bir kez</b> oynanır, sonra günlük sıralamada yerini görürsün.</div>' +
      '<button class="gy-btn" data-gy="basla">▶ Başla</button><button class="gy-btn gri" data-gy="liste">🏆 Bugünün sıralaması</button>');
  }

  function durumHazirla() {
    var gun = istanbulGun(Date.now()), h = havuz();
    if (durum && durum.gun === gun && durum.idx.length) return;
    var idx = gununSorulari(h, gun);
    durum = { gun: gun, idx: idx, set: idx.length ? setOzeti(h, idx) : "", i: 0, puan: 0, dogru: 0, sure: 0, kalan: SURE, kilit: false };
  }

  function basla() {
    var k = kayitAl(durum.gun);
    if (k && k.bitti) { sonuc(k); return; }
    durum.i = 0; durum.puan = 0; durum.dogru = 0; durum.sure = 0;
    kayitYaz(durum.gun, { basladi: true, bitti: false, puan: 0, dogru: 0, sure: 0, set: durum.set });
    try { W.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: ID } })); } catch (e) {}
    soruGoster();
  }

  function soruGoster() {
    var q = havuz()[durum.idx[durum.i]];
    durum.kalan = SURE; durum.kilit = false;
    ciz('<div class="gy-bilgi"><span>Soru ' + (durum.i + 1) + " / " + SORU + "</span><span>⭐ " + durum.puan + '</span><span id="gySure">' + SURE + " sn</span></div>" +
      '<div class="gy-bar"><i id="gyBar" style="width:100%"></i></div>' +
      '<div class="gy-kart"><div class="gy-soru">' + esc(q[0]) + "</div></div>" +
      q[1].map(function (t, j) { return '<button class="gy-sik" data-gy="cevap" data-i="' + j + '"><b>' + "ABCD"[j] + ")</b> " + esc(t) + "</button>"; }).join("") +
      '<button class="gy-bildir" data-gy="bildir">⚑ Soruyu bildir</button>');
    sureBaslat();
  }

  function sureDur() { if (sayac) { clearInterval(sayac); sayac = null; } }
  function sureBaslat() {
    sureDur();
    sayac = setInterval(function () {
      durum.kalan--; durum.sure++;
      var s = root.querySelector("#gySure"), b = root.querySelector("#gyBar");
      if (s) s.textContent = Math.max(0, durum.kalan) + " sn";
      if (b) b.style.width = Math.max(0, durum.kalan / SURE * 100) + "%";
      if (durum.kalan <= 0) { sureDur(); cevapla(-1); }
    }, 1000);
  }

  function cevapla(j) {
    if (durum.kilit) return;
    durum.kilit = true; sureDur();
    var q = havuz()[durum.idx[durum.i]], ok = j === q[2];
    if (ok) { durum.dogru++; durum.puan += puanHesap(true, durum.kalan); }
    var bt = root.querySelectorAll(".gy-sik");
    if (bt[q[2]]) bt[q[2]].classList.add("dogru");
    if (j >= 0 && !ok && bt[j]) bt[j].classList.add("yanlis");
    kayitYaz(durum.gun, { basladi: true, bitti: false, puan: durum.puan, dogru: durum.dogru, sure: durum.sure, set: durum.set, i: durum.i + 1 });
    setTimeout(function () {
      if (!root || !root.classList.contains("acik")) return;
      durum.i++;
      if (durum.i >= SORU) bitir(); else soruGoster();
    }, 1100);
  }

  function bitir() {
    sureDur();
    var k = { basladi: true, bitti: true, puan: durum.puan, dogru: durum.dogru, sure: durum.sure, set: durum.set, gonderildi: false };
    kayitYaz(durum.gun, k);
    try { if (W.Ekonomi && W.Ekonomi.ekle) W.Ekonomi.ekle(20 + durum.dogru * 5); } catch (e) {}
    gonder(k);
    sonuc(k);
  }

  function gonder(k) {
    if (!W.ArenaSunucu || !k || k.gonderildi || !k.set) return Promise.resolve(false);
    var ad = "Oyuncu"; try { if (W.Ekonomi && W.Ekonomi.ad) ad = W.Ekonomi.ad(); } catch (e) {}
    return W.ArenaSunucu.gonder("gunluk_skor", { gun: durum.gun, set: k.set, puan: k.puan, dogru: k.dogru, sure: k.sure, ad: ad })
      .then(function () { k.gonderildi = true; kayitYaz(durum.gun, k); return true; })
      .catch(function () { return false; });
  }

  function sonuc(k) {
    ciz('<div class="gy-kart"><div class="gy-buyuk">⭐ ' + k.puan + '</div><div style="text-align:center;color:#d8d2ff">' + k.dogru + " / " + SORU + " doğru · " + k.sure + " sn</div></div>" +
      '<div class="gy-kart" id="gyListe">Sıralama yükleniyor…</div>' +
      '<div class="gy-alt" style="text-align:center">Yarın yeni sorularla tekrar gel.</div>' +
      '<button class="gy-btn gri" data-gy="kapat">Ana sayfa</button>');
    var once = k.gonderildi ? Promise.resolve(true) : gonder(k);
    once.then(liste);
  }

  function liste() {
    if (!acik()) return;
    var kutu = root && root.querySelector("#gyListe");
    if (!kutu) { ciz('<div class="gy-kart" id="gyListe">Sıralama yükleniyor…</div><button class="gy-btn gri" data-gy="geri">‹ Geri</button>'); kutu = root.querySelector("#gyListe"); }
    if (!W.ArenaSunucu) { kutu.textContent = "Sıralama için internet bağlantısı gerekiyor."; return; }
    W.ArenaSunucu.gonder("gunluk_liste", { gun: durum.gun, set: durum.set }).then(function (d) {
      var k2 = root && root.querySelector("#gyListe"); if (!k2) return;
      if (!d || !d.ilk || !d.ilk.length) { k2.textContent = "Bugün henüz kimse bitirmedi. İlk sen ol!"; return; }
      k2.innerHTML = '<b>🏆 Bugünün sıralaması</b> <span class="gy-alt">(' + d.toplam + " oyuncu)</span>" +
        d.ilk.map(function (x, i) { return '<div class="gy-satir' + (x.ben ? " ben" : "") + '"><span>' + (i + 1) + ". " + esc(x.ad) + "</span><span>⭐ " + x.puan + "</span></div>"; }).join("") +
        (d.sira > 10 ? '<div class="gy-satir ben"><span>' + d.sira + ". Sen</span><span></span></div>" : "");
    }).catch(function () {
      var k2 = root && root.querySelector("#gyListe"); if (k2) k2.textContent = "Sıralama alınamadı. İnternet bağlantını kontrol et.";
    });
  }

  function tikla(e) {
    var b = e.target.closest("[data-gy]"); if (!b) return;
    var a = b.getAttribute("data-gy");
    if (a === "kapat") kapat();
    else if (a === "basla") basla();
    else if (a === "liste") liste();
    else if (a === "geri") giris();
    else if (a === "cevap") cevapla(+b.getAttribute("data-i"));
    else if (a === "bildir" && W.ArenaSoruBildir && !durum.kilit) {
      var q = havuz()[durum.idx[durum.i]]; sureDur();
      W.ArenaSoruBildir.ac({ metin: q[0], siklar: q[1], dogru: q[2], no: durum.idx[durum.i], oyun: ID }, function () { if (!durum.kilit && acik()) sureBaslat(); });
    }
  }

  function acik() { return !!(root && root.classList.contains("acik")); }
  function ac() { kur(); durum = null; durumHazirla(); root.classList.add("acik"); giris(); return true; }
  function kapat() {
    sureDur();
    if (durum) {
      var k = kayitAl(durum.gun);
      // oyun yarıda bırakılırsa o anki skorla biter (günde tek deneme)
      if (k && k.basladi && !k.bitti) { durum.i = SORU; bitir(); }
    }
    if (root) { root.classList.remove("acik"); root.innerHTML = ""; }
    try { if (W.ArenaDunyayaDon) W.ArenaDunyayaDon(); } catch (e) {}
  }

  var api = { istanbulGun: istanbulGun, gununSorulari: gununSorulari, setOzeti: setOzeti, puanHesap: puanHesap, SORU: SORU, SURE: SURE };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  var prev = W.ArenaMiniOyunlar;
  W.ArenaMiniOyunlar = Object.assign({}, prev || {}, {
    ac: function (k) { if (k === ID) return ac(); return prev && prev.ac ? prev.ac(k) : false; },
    varMi: function (k) { return k === ID || !!(prev && prev.varMi && prev.varMi(k)); },
    kapat: function () { if (acik()) kapat(); else if (prev && prev.kapat) prev.kapat(); },
    liste: function () { var l = prev && prev.liste ? prev.liste() : []; return l.indexOf(ID) < 0 ? l.concat(ID) : l; }
  });
  W.ArenaGununYarismasi = Object.assign({ ac: ac, kapat: kapat, acik: acik }, api);
  document.addEventListener("anasayfa", function () { if (acik()) kapat(); });
})(typeof window !== "undefined" ? window : globalThis);
