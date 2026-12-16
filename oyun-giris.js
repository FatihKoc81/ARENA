/* Oyun giriş ekranı (sahip 2026-12-16: Bilardo, Mangala, Kart Partisi, Poker, Kule Zıpla, Renk Yolu için tasarım görseli, "Bunları uygula").
   Üstte oyunun sahibin görselinden kesilmiş afişi (geri + ayarlar görselin içinde, üstlerine görünmez düğme), altta üç mod düğmesi ve
   Sıralama / Kurallar / Başarımlar. Düğmeler yalnız gerçekten var olan modları çalıştırır; online modu olmayan oyunlarda "Yakında". */
(function () {
  "use strict";
  if (window.ArenaOyunGiris) return;
  var V = "1";
  // bot: bota karşı mod var; solo: tek kişilik; online: gerçek online mod var (Poker: masa-gercek.js + Oyun Salonu)
  var OYUN = {
    bilardo: { ad: "Bilardo", arka: "#010e19", tur: "bot", kural: "8 top bilardo, bota karşı.<br>Parmağını beyaz topun arkasına koy, geri çek ve bırak.<br>İlk soktuğun renk (kırmızı ya da mavi) senin grubun olur; önce kendi topuna vurmalısın.<br>Kendi toplarını bitirince siyah 8'i sok. Siyah erken girerse kaybedersin." },
    mangala: { ad: "Mangala", arka: "#16060d", tur: "bot", kural: "Türk mangalası, bota karşı.<br>Kendi kuyularından birine dokun; taşlar sırayla birer birer dağıtılır.<br>Oyun bitince hazinesinde en çok taş olan kazanır." },
    kartParti: { ad: "Kart Partisi", arka: "#10051a", tur: "bot", kural: "3 bota karşı kart oyunu.<br>Ortadaki kartın rengini ya da sayısını eşle.<br>+2, +4, yön ve engel kartlarıyla rakiplerini zorla; renk kartı rengi seçtirir.<br>Elindeki kartları ilk bitiren kazanır." },
    poker: { ad: "Poker", arka: "#080811", tur: "online", kural: "5 kişilik Texas Hold'em poker.<br>Her oyuncuya 2 kapalı kart verilir, ortaya 5 kart açılır.<br>Elindeki 2 kart ile ortadaki 5 karttan en iyi 5'li eli kuran kazanır.<br>Sıra sende: çekil, kontrol, gör ya da artır." },
    kuleZipla: { ad: "Kule Zıpla", arka: "#060a1c", tur: "solo", kural: "Kuleyi parmağınla sağa sola döndür.<br>Top boşluklardan aşağı düşsün; kırmızı katlara değerse oyun biter.<br>Dibe ulaşınca sonraki seviyeye geçersin." },
    renkYolu: { ad: "Renk Yolu", arka: "#090816", tur: "solo", kural: "Noktadan başla, parmağınla yol çiz ve yıldıza ulaş.<br>Bölüm, tüm kareler dolduğunda biter." }
  };
  var root = null, sec = null;

  function H() { return window.ArenaHub || {}; }
  function oku(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } }
  function pencere(baslik, mesaj) {
    if (window.Ekonomi && window.Ekonomi.sor) window.Ekonomi.sor(baslik, mesaj, [{ t: "Tamam", c: "gri", f: function () {} }]);
    else alert(baslik + "\n\n" + String(mesaj).replace(/<br>/g, "\n").replace(/<[^>]+>/g, ""));
  }
  function yakinda(n) { pencere(n, "Bu oyunda bu mod henüz yok; sonraki geliştirme aşamasında açılacak.<br>Şimdilik " + (OYUN[sec].tur === "solo" ? "tek başına" : "bota karşı") + " oynayabilirsin."); }

  var IKON = {
    oyna: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="#fff"/></svg>',
    robot: '<svg viewBox="0 0 48 48"><rect x="22" y="3" width="4" height="7" rx="2" fill="#bfe3ff"/><circle cx="24" cy="4" r="3" fill="#bfe3ff"/><rect x="7" y="11" width="34" height="27" rx="9" fill="#d9efff"/><rect x="12" y="17" width="24" height="14" rx="6" fill="#123a66"/><circle cx="19" cy="24" r="3" fill="#53e3ff"/><circle cx="29" cy="24" r="3" fill="#53e3ff"/><rect x="2" y="19" width="5" height="11" rx="2.5" fill="#9cc9ef"/><rect x="41" y="19" width="5" height="11" rx="2.5" fill="#9cc9ef"/></svg>',
    grup: '<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="7" fill="#e3c8ff"/><path d="M11 38c0-8 6-13 13-13s13 5 13 13z" fill="#e3c8ff"/><circle cx="10" cy="19" r="5" fill="#c9a2f5"/><path d="M1 36c0-6 4-10 9-10 2 0 4 .5 5 1.5-3 2.5-5 6-5 10z" fill="#c9a2f5"/><circle cx="38" cy="19" r="5" fill="#c9a2f5"/><path d="M47 36c0-6-4-10-9-10-2 0-4 .5-5 1.5 3 2.5 5 6 5 10z" fill="#c9a2f5"/></svg>',
    kisi: '<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="8" fill="#d9efff"/><path d="M9 40c0-9 7-15 15-15s15 6 15 15z" fill="#d9efff"/></svg>',
    sira: '<svg viewBox="0 0 48 48"><defs><linearGradient id="ogA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#e59a12"/></linearGradient></defs><rect x="6" y="24" width="10" height="18" rx="2" fill="url(#ogA)"/><rect x="19" y="8" width="10" height="34" rx="2" fill="url(#ogA)"/><rect x="32" y="17" width="10" height="25" rx="2" fill="url(#ogA)"/></svg>',
    kitap: '<svg viewBox="0 0 48 48"><path d="M4 10c7-2 14-1 19 3v27c-5-4-12-5-19-3z" fill="#ffd34d"/><path d="M44 10c-7-2-14-1-19 3v27c5-4 12-5 19-3z" fill="#f2b21e"/><path d="M8 15c4-1 8 0 11 2M8 20c4-1 8 0 11 2M8 25c4-1 8 0 11 2M29 17c3-2 7-3 11-2M29 22c3-2 7-3 11-2M29 27c3-2 7-3 11-2" stroke="#9a5b00" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    kupa: '<svg viewBox="0 0 48 48"><path d="M14 5h20v11c0 7-4 12-10 12S14 23 14 16z" fill="#ffc21a"/><path d="M14 8H6c0 7 4 11 9 11M34 8h8c0 7-4 11-9 11" stroke="#ffc21a" stroke-width="3.2" fill="none"/><rect x="21" y="27" width="6" height="8" fill="#e59a12"/><rect x="14" y="35" width="20" height="7" rx="2" fill="#ffc21a"/></svg>'
  };

  function css() {
    if (document.getElementById("ogCss")) return;
    var s = document.createElement("style"); s.id = "ogCss";
    s.textContent =
      "#ogEkran{position:fixed;inset:0;z-index:99995;display:none;flex-direction:column;align-items:center;overflow:hidden;color:#fff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-tap-highlight-color:transparent;user-select:none;background:var(--og-bg,#0a0716)}" +
      "#ogEkran.ac{display:flex}" +
      "#ogEkran .og-ic{position:relative;width:100%;max-width:560px;height:100%;display:flex;flex-direction:column;padding-bottom:env(safe-area-inset-bottom)}" +
      "#ogEkran .og-afis{position:relative;flex:0 0 auto;width:100%;margin-top:env(safe-area-inset-top)}" +
      "#ogEkran .og-afis img{display:block;width:100%;height:auto;-webkit-mask:linear-gradient(#000 80%,transparent);mask:linear-gradient(#000 80%,transparent)}" +
      "#ogEkran .og-afis::before{content:'';position:absolute;left:-30%;right:-30%;top:0;bottom:0;background:var(--og-bg);z-index:-1}" +
      "#ogEkran .og-gz{position:absolute;top:1.2%;width:14%;aspect-ratio:1;border:0;background:transparent;border-radius:50%;padding:0}" +
      "#ogEkran .og-geri{left:1.6%}#ogEkran .og-ayar{right:1.6%}" +
      "#ogEkran .og-alt{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;min-height:0;padding:0 0 2vh;margin-top:-4%;position:relative}" +
      "#ogEkran .og-modlar{display:flex;flex-direction:column;align-items:center;gap:min(4vw,18px);width:100%}" +
      "#ogEkran .og-mod{--c:#39e85c;--c2:#0f5f1c;position:relative;display:flex;align-items:center;justify-content:center;width:72%;max-width:380px;height:min(14.4vw,66px);border-radius:999px;border:min(.75vw,3px) solid var(--c);" +
      "background:linear-gradient(180deg,color-mix(in srgb,var(--c2) 70%,#fff 12%),var(--c2) 55%,color-mix(in srgb,var(--c2) 70%,#000));box-shadow:0 0 min(3vw,14px) var(--c),inset 0 0 min(3vw,14px) color-mix(in srgb,var(--c) 45%,transparent);" +
      "color:#fff;font:700 min(4.6vw,21px)/1 system-ui,sans-serif;text-shadow:0 1px 2px #000;padding:0 0 0 min(6vw,28px);transition:transform .12s}" +
      "#ogEkran .og-mod:active,#ogEkran .og-kare:active{transform:scale(.96)}" +
      "#ogEkran .og-mod svg{position:absolute;left:min(9vw,42px);top:50%;transform:translateY(-50%);width:min(7.2vw,34px);height:min(7.2vw,34px)}" +
      "#ogEkran .og-mod.mavi{--c:#2f8dff;--c2:#0b2a66}#ogEkran .og-mod.mor{--c:#b45cff;--c2:#3a1170}" +
      "#ogEkran .og-mod i{position:absolute;right:min(5vw,22px);top:0;transform:translateY(-62%);box-shadow:0 2px 6px #0009;font:800 min(2.4vw,11px)/1 system-ui;font-style:normal;letter-spacing:.4px;background:#ffc21a;color:#3a2300;border-radius:99px;padding:min(1vw,4px) min(1.6vw,7px);text-shadow:none}" +
      "#ogEkran .og-kareler{display:flex;justify-content:center;gap:min(5vw,24px);width:100%}" +
      "#ogEkran .og-kare{width:min(23vw,104px);aspect-ratio:1/.86;border-radius:min(3.6vw,16px);border:1px solid #ffffff2a;background:linear-gradient(180deg,#232338,#11111f);box-shadow:0 4px 12px #0008,inset 0 1px 0 #ffffff22;color:#fff;" +
      "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(1.4vw,6px);font:600 min(3vw,13px)/1 system-ui;padding:0}" +
      "#ogEkran .og-kare svg{width:min(8vw,36px);height:min(8vw,36px)}";
    document.head.appendChild(s);
  }

  function ciz() {
    var o = OYUN[sec], t = o.tur;
    var m1 = t === "solo" ? ["oyna", "Hemen Oyna", IKON.oyna, ""] : ["online", "Online Oyna", IKON.oyna, ""];
    var m2 = t === "solo" ? ["online", "Online Oyna", IKON.kisi, "mavi"] : ["bot", "Bota Karşı", IKON.robot, "mavi"];
    var m3 = ["arkadas", "Arkadaşla Oyna", IKON.grup, "mor"];
    var yok = function (k) { return t !== "online" && (k === "online" || k === "arkadas"); };
    var btn = function (m) { return '<button class="og-mod ' + m[3] + '" data-og="' + m[0] + '">' + m[2] + "<span>" + m[1] + "</span>" + (yok(m[0]) ? "<i>YAKINDA</i>" : "") + "</button>"; };
    root.style.setProperty("--og-bg", o.arka);
    root.innerHTML = '<div class="og-ic"><div class="og-afis"><img src="assets/giris/' + sec + ".webp?v=" + V + '" alt="' + o.ad + '" decoding="async">' +
      '<button class="og-gz og-geri" data-og="geri" aria-label="Geri"></button><button class="og-gz og-ayar" data-og="ayar" aria-label="Ayarlar"></button></div>' +
      '<div class="og-alt"><div class="og-modlar">' + btn(m1) + btn(m2) + btn(m3) + "</div>" +
      '<div class="og-kareler"><button class="og-kare" data-og="sira">' + IKON.sira + "<span>Sıralama</span></button>" +
      '<button class="og-kare" data-og="kural">' + IKON.kitap + "<span>Kurallar</span></button>" +
      '<button class="og-kare" data-og="basari">' + IKON.kupa + "<span>Başarımlar</span></button></div></div></div>";
  }

  function basarim() {
    var o = OYUN[sec], s;
    if (sec === "bilardo" || sec === "mangala") { s = oku(sec === "bilardo" ? "arena_bl_skor" : "arena_mg_skor", [0, 0]); s = "Kazandığın: <b>" + (s[0] | 0) + "</b><br>Botun kazandığı: <b>" + (s[1] | 0) + "</b>"; }
    else if (sec === "kartParti") { s = oku("arena_kp_stat", { o: 0, k: 0 }); s = "Oynanan el: <b>" + (s.o | 0) + "</b><br>Kazandığın: <b>" + (s.k | 0) + "</b>"; }
    else if (sec === "kuleZipla") s = "En yüksek puan: <b>" + (oku("arena_kz_en", 0) | 0) + "</b><br>Ulaştığın seviye: <b>" + (oku("arena_kz_sev", 1) | 0) + "</b>";
    else if (sec === "renkYolu") s = "Ulaştığın seviye: <b>" + (oku("arena_ry_sev", 1) | 0) + "</b>";
    else s = "Poker sonuçların masada tutulur; genel sıralamanı Sıralama'da görebilirsin.";
    pencere("🏆 " + o.ad + " · Başarımlar", s);
  }

  function oyunaGec(f) { kapat(true); setTimeout(function () { try { f(); } catch (e) { console.error("Oyun girişi:", e); } }, 30); }
  function oynaBot() {
    if (sec === "poker") {
      if (window.ArenaGercekMasa && window.ArenaGercekMasa.ac) return oyunaGec(function () { window.ArenaGercekMasa.ac("poker"); });
      return pencere("Poker", "Masa şu anda açılamadı.");
    }
    var id = sec; oyunaGec(function () { var h = H(); if (h.launchGame) h.launchGame(id); });
  }
  function eylem(k) {
    var t = OYUN[sec].tur;
    if (k === "geri") return kapat();
    if (k === "ayar") { var h = H(); if (h.account) h.account(); return; }
    if (k === "sira") { var h2 = H(); if (h2.league) h2.league(); return; }
    if (k === "kural") return pencere("📖 " + OYUN[sec].ad + " · Kurallar", OYUN[sec].kural);
    if (k === "basari") return basarim();
    if (k === "oyna" || k === "bot") return oynaBot();
    if (k === "online") {
      if (t === "online" && window.ArenaSalonLobi) return oyunaGec(function () { window.ArenaSalonLobi.ac("poker"); });
      return yakinda("Online Oyna");
    }
    if (k === "arkadas") {
      if (t === "online" && window.ArenaGercekMasa && window.ArenaGercekMasa.onlineKur) return oyunaGec(function () { window.ArenaGercekMasa.onlineKur(true, "poker"); });
      return yakinda("Arkadaşla Oyna");
    }
  }

  function ac(id) {
    if (!OYUN[id]) return false;
    css();
    if (!root) {
      root = document.createElement("div"); root.id = "ogEkran"; document.body.appendChild(root);
      root.addEventListener("click", function (e) { var b = e.target.closest("[data-og]"); if (!b || !root.contains(b)) return; e.preventDefault(); eylem(b.dataset.og); });
    }
    sec = id; ciz(); root.classList.add("ac");
    try { window.scrollTo(0, 0); } catch (e) {}
    return true;
  }
  function acik() { return !!(root && root.classList.contains("ac")); }
  function kapat(oyunaGecis) {
    if (!acik()) return false;
    root.classList.remove("ac"); root.innerHTML = "";
    if (!oyunaGecis) { var h = H(); if (h.goHome) h.goHome(); }
    return true;
  }
  document.addEventListener("anasayfa", function () { if (acik()) kapat(true); });
  window.ArenaOyunGiris = { ac: ac, acik: acik, var: function (id) { return !!OYUN[id]; }, kapat: function () { return kapat(); }, geri: function () { return kapat(); } };
})();
